import { type MutableVector3, Vector3, type Vector3Like } from "./Vector3";

type Column = [number, number, number, number];
type Elements = [...Column, ...Column, ...Column, ...Column];
type MatrixOperand = Matrix4 | MutableMatrix4;

let elementsOf: (matrix: MatrixOperations) => Elements;

/**
 * Shared calculations for right-handed coordinates and column vectors.
 * Elements are stored in column-major order. A product A × B applies B first.
 */
abstract class MatrixOperations {
  readonly #elements: Elements;

  static {
    elementsOf = (matrix) => matrix.#elements;
  }

  constructor(elements: Elements) {
    this.#elements = elements;
  }

  /**
   * Copies 16 column-major elements to the start of a caller-owned array.
   * @throws RangeError if the output has fewer than 16 elements.
   */
  writeTo(out: Float32Array | Float64Array): void {
    Float32Array.prototype.set.call(out, this.#elements);
  }

  /** Returns this × other as an immutable matrix. */
  multiply(other: MatrixOperand): Matrix4 {
    // prettier-ignore
    const result: Elements = [
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ];
    this.#multiply(other, result);
    return new Matrix4(...result);
  }

  /** Writes this × other, allowing either mutable operand to be the output. */
  multiplyInto(other: MatrixOperand, out: MutableMatrix4): MutableMatrix4 {
    this.#multiply(other, out.#elements);
    return out;
  }

  #multiply(other: MatrixOperand, result: Elements): void {
    const a = this.#elements;
    const b = other.#elements;

    // Cache the left operand before writing. Each right column is read before
    // its result column is written, so either operand can also be the output.
    // prettier-ignore
    const a00 = a[0], a01 = a[4], a02 = a[8], a03 = a[12],
          a10 = a[1], a11 = a[5], a12 = a[9], a13 = a[13],
          a20 = a[2], a21 = a[6], a22 = a[10], a23 = a[14],
          a30 = a[3], a31 = a[7], a32 = a[11], a33 = a[15];

    for (let column = 0; column < 16; column += 4) {
      const x = b[column]!;
      const y = b[column + 1]!;
      const z = b[column + 2]!;
      const w = b[column + 3]!;
      result[column] = a00 * x + a01 * y + a02 * z + a03 * w;
      result[column + 1] = a10 * x + a11 * y + a12 * z + a13 * w;
      result[column + 2] = a20 * x + a21 * y + a22 * z + a23 * w;
      result[column + 3] = a30 * x + a31 * y + a32 * z + a33 * w;
    }
  }

  /**
   * Returns the inverse as an immutable matrix, or undefined if the computed
   * determinant is zero or non-finite or an inverse element is non-finite.
   */
  invert(): Matrix4 | undefined {
    return this.#invert();
  }

  /** Writes the inverse to a mutable output and preserves it on failure. */
  invertInto(out: MutableMatrix4): MutableMatrix4 | undefined {
    return this.#invert(out);
  }

  #invert(): Matrix4 | undefined;
  #invert(out: MutableMatrix4): MutableMatrix4 | undefined;
  #invert(out?: MutableMatrix4): MatrixOperand | undefined {
    const m = this.#elements;

    // Reuse 2 × 2 minors from the first and last pairs of columns.
    const left01 = m[0] * m[5] - m[1] * m[4];
    const left02 = m[0] * m[6] - m[2] * m[4];
    const left03 = m[0] * m[7] - m[3] * m[4];
    const left12 = m[1] * m[6] - m[2] * m[5];
    const left13 = m[1] * m[7] - m[3] * m[5];
    const left23 = m[2] * m[7] - m[3] * m[6];
    const right01 = m[8] * m[13] - m[9] * m[12];
    const right02 = m[8] * m[14] - m[10] * m[12];
    const right03 = m[8] * m[15] - m[11] * m[12];
    const right12 = m[9] * m[14] - m[10] * m[13];
    const right13 = m[9] * m[15] - m[11] * m[13];
    const right23 = m[10] * m[15] - m[11] * m[14];

    const determinant =
      left01 * right23 -
      left02 * right13 +
      left03 * right12 +
      left12 * right03 -
      left13 * right02 +
      left23 * right01;
    if (determinant === 0 || !Number.isFinite(determinant)) {
      return undefined;
    }

    // Divide directly so a finite inverse can still be returned when the
    // reciprocal of a very small determinant would overflow.
    const i00 =
      (m[5] * right23 - m[6] * right13 + m[7] * right12) / determinant;
    const i01 =
      (m[2] * right13 - m[1] * right23 - m[3] * right12) / determinant;
    const i02 =
      (m[13] * left23 - m[14] * left13 + m[15] * left12) / determinant;
    const i03 = (m[10] * left13 - m[9] * left23 - m[11] * left12) / determinant;
    const i10 =
      (m[6] * right03 - m[4] * right23 - m[7] * right02) / determinant;
    const i11 =
      (m[0] * right23 - m[2] * right03 + m[3] * right02) / determinant;
    const i12 =
      (m[14] * left03 - m[12] * left23 - m[15] * left02) / determinant;
    const i13 = (m[8] * left23 - m[10] * left03 + m[11] * left02) / determinant;
    const i20 =
      (m[4] * right13 - m[5] * right03 + m[7] * right01) / determinant;
    const i21 =
      (m[1] * right03 - m[0] * right13 - m[3] * right01) / determinant;
    const i22 =
      (m[12] * left13 - m[13] * left03 + m[15] * left01) / determinant;
    const i23 = (m[9] * left03 - m[8] * left13 - m[11] * left01) / determinant;
    const i30 =
      (m[5] * right02 - m[4] * right12 - m[6] * right01) / determinant;
    const i31 =
      (m[0] * right12 - m[1] * right02 + m[2] * right01) / determinant;
    const i32 =
      (m[13] * left02 - m[12] * left12 - m[14] * left01) / determinant;
    const i33 = (m[8] * left12 - m[9] * left02 + m[10] * left01) / determinant;

    // prettier-ignore
    const largestMagnitude = Math.max(
      Math.abs(i00), Math.abs(i01), Math.abs(i02), Math.abs(i03),
      Math.abs(i10), Math.abs(i11), Math.abs(i12), Math.abs(i13),
      Math.abs(i20), Math.abs(i21), Math.abs(i22), Math.abs(i23),
      Math.abs(i30), Math.abs(i31), Math.abs(i32), Math.abs(i33),
    );
    if (!Number.isFinite(largestMagnitude)) {
      return undefined;
    }

    // prettier-ignore
    return writeMatrix4(
      out,
      i00, i01, i02, i03,
      i10, i11, i12, i13,
      i20, i21, i22, i23,
      i30, i31, i32, i33,
    );
  }

  /**
   * Returns the transformed point after division by w, or undefined when w
   * is zero or non-finite.
   */
  transformPoint(point: Vector3Like): Vector3 | undefined {
    return this.#transformPoint(point);
  }

  /**
   * Writes the transformed point to a reusable output, which may be the input.
   * If w is zero or non-finite, returns undefined and leaves the output unchanged.
   */
  transformPointInto(
    point: Vector3Like,
    out: MutableVector3,
  ): MutableVector3 | undefined {
    return this.#transformPoint(point, out);
  }

  #transformPoint(point: Vector3Like): Vector3 | undefined;
  #transformPoint(
    point: Vector3Like,
    out: MutableVector3,
  ): MutableVector3 | undefined;
  #transformPoint(
    point: Vector3Like,
    out?: MutableVector3,
  ): Vector3 | MutableVector3 | undefined {
    const { x, y, z } = point;
    const m = this.#elements;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w === 0 || !Number.isFinite(w)) {
      return undefined;
    }
    const tx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
    const ty = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    const tz = (m[2] * x + m[6] * y + m[10] * z + m[14]) / w;
    return out ? out.set(tx, ty, tz) : new Vector3(tx, ty, tz);
  }
}

/** An immutable 4 × 4 matrix. */
export class Matrix4 extends MatrixOperations {
  declare private readonly immutable: void;
  static #identity: Matrix4 | undefined;
  static #zero: Matrix4 | undefined;

  /** Shared identity matrix. */
  static get IDENTITY(): Matrix4 {
    return (Matrix4.#identity ??= new Matrix4());
  }

  /** Shared zero matrix. All 16 elements are zero. */
  static get ZERO(): Matrix4 {
    // prettier-ignore
    return (Matrix4.#zero ??= new Matrix4(
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ));
  }

  /** Creates a matrix from column-major elements, defaulting to identity. */
  // prettier-ignore
  constructor(
    c0r0 = 1, c0r1 = 0, c0r2 = 0, c0r3 = 0,
    c1r0 = 0, c1r1 = 1, c1r2 = 0, c1r3 = 0,
    c2r0 = 0, c2r1 = 0, c2r2 = 1, c2r3 = 0,
    c3r0 = 0, c3r1 = 0, c3r2 = 0, c3r3 = 1,
  ) {
    const elements: Elements = [
      c0r0, c0r1, c0r2, c0r3,
      c1r0, c1r1, c1r2, c1r3,
      c2r0, c2r1, c2r2, c2r3,
      c3r0, c3r1, c3r2, c3r3,
    ];
    Object.freeze(elements);
    super(elements);
    Object.freeze(this);
  }

  /** Creates a translation along the three axes. */
  static fromTranslation(x: number, y: number, z: number): Matrix4 {
    return new Matrix4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1);
  }

  /** Creates a scale along the three axes. */
  static fromScale(x: number, y: number, z: number): Matrix4 {
    return new Matrix4(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
  }

  /** Creates a right-handed X-axis rotation in radians. */
  static fromRotationX(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Matrix4(1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1);
  }

  /** Creates a right-handed Y-axis rotation in radians. */
  static fromRotationY(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Matrix4(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1);
  }

  /** Creates a right-handed Z-axis rotation in radians. */
  static fromRotationZ(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Matrix4(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }
}

/** Writable 4 × 4 matrix for reuse as an output. Defaults to identity. */
export class MutableMatrix4 extends MatrixOperations {
  // prettier-ignore
  constructor() {
    super([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  }

  /** Replaces all elements in column-major order. Indices are column, row. */
  // prettier-ignore
  set(
    c0r0: number, c0r1: number, c0r2: number, c0r3: number,
    c1r0: number, c1r1: number, c1r2: number, c1r3: number,
    c2r0: number, c2r1: number, c2r2: number, c2r3: number,
    c3r0: number, c3r1: number, c3r2: number, c3r3: number,
  ): this {
    const elements = elementsOf(this);
    elements[0] = c0r0;
    elements[1] = c0r1;
    elements[2] = c0r2;
    elements[3] = c0r3;
    elements[4] = c1r0;
    elements[5] = c1r1;
    elements[6] = c1r2;
    elements[7] = c1r3;
    elements[8] = c2r0;
    elements[9] = c2r1;
    elements[10] = c2r2;
    elements[11] = c2r3;
    elements[12] = c3r0;
    elements[13] = c3r1;
    elements[14] = c3r2;
    elements[15] = c3r3;
    return this;
  }

  /** Replaces this matrix with the identity. */
  setIdentity(): this {
    return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a translation along the three axes. */
  setTranslation(x: number, y: number, z: number): this {
    return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1);
  }

  /** Replaces this matrix with a scale along the three axes. */
  setScale(x: number, y: number, z: number): this {
    return this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed X-axis rotation in radians. */
  setRotationX(angle: number): this {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed Y-axis rotation in radians. */
  setRotationY(angle: number): this {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed Z-axis rotation in radians. */
  setRotationZ(angle: number): this {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }
}

/** @internal Writes column-major elements to an output or creates a value. */
// prettier-ignore
export function writeMatrix4(
  out: MutableMatrix4 | undefined,
  c0r0: number, c0r1: number, c0r2: number, c0r3: number,
  c1r0: number, c1r1: number, c1r2: number, c1r3: number,
  c2r0: number, c2r1: number, c2r2: number, c2r3: number,
  c3r0: number, c3r1: number, c3r2: number, c3r3: number,
): MatrixOperand {
  return out
    ? out.set(
        c0r0, c0r1, c0r2, c0r3,
        c1r0, c1r1, c1r2, c1r3,
        c2r0, c2r1, c2r2, c2r3,
        c3r0, c3r1, c3r2, c3r3,
      )
    : new Matrix4(
        c0r0, c0r1, c0r2, c0r3,
        c1r0, c1r1, c1r2, c1r3,
        c2r0, c2r1, c2r2, c2r3,
        c3r0, c3r1, c3r2, c3r3,
      );
}
