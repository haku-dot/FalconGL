import { type Vector3, type Vector3Like } from "./Vector3";

/**
 * A mutable 4 × 4 matrix for right-handed coordinates and column vectors.
 *
 * @remarks
 * Values are read and written in column-major order. A product A × B
 * applies B first. Operations with an output support reusing either operand
 * as the output, and return the output on success.
 */
export class Matrix4 {
  readonly #elements: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

  /** Creates an identity matrix. */
  constructor() {}

  /** Replaces all elements in column-major order. Indices are column, row. */
  set(
    c0r0: number,
    c0r1: number,
    c0r2: number,
    c0r3: number,
    c1r0: number,
    c1r1: number,
    c1r2: number,
    c1r3: number,
    c2r0: number,
    c2r1: number,
    c2r2: number,
    c2r3: number,
    c3r0: number,
    c3r1: number,
    c3r2: number,
    c3r3: number,
  ): Matrix4 {
    const elements = this.#elements;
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

  /**
   * Copies 16 column-major elements to the start of a caller-owned array.
   * @throws RangeError if the output has fewer than 16 elements.
   */
  writeTo(out: Float32Array | Float64Array): void {
    out.set(this.#elements);
  }

  /** Replaces this matrix with the identity. */
  setIdentity(): Matrix4 {
    return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a translation along the three axes. */
  setTranslation(x: number, y: number, z: number): Matrix4 {
    return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1);
  }

  /** Replaces this matrix with a scale along the three axes. */
  setScale(x: number, y: number, z: number): Matrix4 {
    return this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed X-axis rotation in radians. */
  setRotationX(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed Y-axis rotation in radians. */
  setRotationY(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1);
  }

  /** Replaces this matrix with a right-handed Z-axis rotation in radians. */
  setRotationZ(angle: number): Matrix4 {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return this.set(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  /** Writes this × other. The output defaults to this matrix. */
  multiply(other: Matrix4, out: Matrix4 = this): Matrix4 {
    const a = this.#elements;
    const b = other.#elements;
    // Evaluate every column before committing writes to an aliased output.
    return out.set(
      a[0] * b[0] + a[4] * b[1] + a[8] * b[2] + a[12] * b[3],
      a[1] * b[0] + a[5] * b[1] + a[9] * b[2] + a[13] * b[3],
      a[2] * b[0] + a[6] * b[1] + a[10] * b[2] + a[14] * b[3],
      a[3] * b[0] + a[7] * b[1] + a[11] * b[2] + a[15] * b[3],
      a[0] * b[4] + a[4] * b[5] + a[8] * b[6] + a[12] * b[7],
      a[1] * b[4] + a[5] * b[5] + a[9] * b[6] + a[13] * b[7],
      a[2] * b[4] + a[6] * b[5] + a[10] * b[6] + a[14] * b[7],
      a[3] * b[4] + a[7] * b[5] + a[11] * b[6] + a[15] * b[7],
      a[0] * b[8] + a[4] * b[9] + a[8] * b[10] + a[12] * b[11],
      a[1] * b[8] + a[5] * b[9] + a[9] * b[10] + a[13] * b[11],
      a[2] * b[8] + a[6] * b[9] + a[10] * b[10] + a[14] * b[11],
      a[3] * b[8] + a[7] * b[9] + a[11] * b[10] + a[15] * b[11],
      a[0] * b[12] + a[4] * b[13] + a[8] * b[14] + a[12] * b[15],
      a[1] * b[12] + a[5] * b[13] + a[9] * b[14] + a[13] * b[15],
      a[2] * b[12] + a[6] * b[13] + a[10] * b[14] + a[14] * b[15],
      a[3] * b[12] + a[7] * b[13] + a[11] * b[14] + a[15] * b[15],
    );
  }

  /**
   * Writes the inverse to the output, which defaults to this matrix.
   * Returns undefined and leaves the output unchanged if the computed
   * determinant is zero or non-finite, or any inverse element is non-finite.
   */
  invert(out: Matrix4 = this): Matrix4 | undefined {
    // The two indices in each element name are column and row.
    const m = this.#elements;
    const a00 = m[0];
    const a01 = m[1];
    const a02 = m[2];
    const a03 = m[3];
    const a10 = m[4];
    const a11 = m[5];
    const a12 = m[6];
    const a13 = m[7];
    const a20 = m[8];
    const a21 = m[9];
    const a22 = m[10];
    const a23 = m[11];
    const a30 = m[12];
    const a31 = m[13];
    const a32 = m[14];
    const a33 = m[15];

    // Reuse 2 × 2 minors from the first and last pairs of columns.
    const left01 = a00 * a11 - a01 * a10;
    const left02 = a00 * a12 - a02 * a10;
    const left03 = a00 * a13 - a03 * a10;
    const left12 = a01 * a12 - a02 * a11;
    const left13 = a01 * a13 - a03 * a11;
    const left23 = a02 * a13 - a03 * a12;
    const right01 = a20 * a31 - a21 * a30;
    const right02 = a20 * a32 - a22 * a30;
    const right03 = a20 * a33 - a23 * a30;
    const right12 = a21 * a32 - a22 * a31;
    const right13 = a21 * a33 - a23 * a31;
    const right23 = a22 * a33 - a23 * a32;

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

    // Divide the transposed cofactors by the determinant before writing output.
    const i00 = (a11 * right23 - a12 * right13 + a13 * right12) / determinant;
    const i01 = (a02 * right13 - a01 * right23 - a03 * right12) / determinant;
    const i02 = (a31 * left23 - a32 * left13 + a33 * left12) / determinant;
    const i03 = (a22 * left13 - a21 * left23 - a23 * left12) / determinant;
    const i10 = (a12 * right03 - a10 * right23 - a13 * right02) / determinant;
    const i11 = (a00 * right23 - a02 * right03 + a03 * right02) / determinant;
    const i12 = (a32 * left03 - a30 * left23 - a33 * left02) / determinant;
    const i13 = (a20 * left23 - a22 * left03 + a23 * left02) / determinant;
    const i20 = (a10 * right13 - a11 * right03 + a13 * right01) / determinant;
    const i21 = (a01 * right03 - a00 * right13 - a03 * right01) / determinant;
    const i22 = (a30 * left13 - a31 * left03 + a33 * left01) / determinant;
    const i23 = (a21 * left03 - a20 * left13 - a23 * left01) / determinant;
    const i30 = (a11 * right02 - a10 * right12 - a12 * right01) / determinant;
    const i31 = (a00 * right12 - a01 * right02 + a02 * right01) / determinant;
    const i32 = (a31 * left02 - a30 * left12 - a32 * left01) / determinant;
    const i33 = (a20 * left12 - a21 * left02 + a22 * left01) / determinant;

    if (
      !Number.isFinite(
        Math.max(
          Math.abs(i00),
          Math.abs(i01),
          Math.abs(i02),
          Math.abs(i03),
          Math.abs(i10),
          Math.abs(i11),
          Math.abs(i12),
          Math.abs(i13),
          Math.abs(i20),
          Math.abs(i21),
          Math.abs(i22),
          Math.abs(i23),
          Math.abs(i30),
          Math.abs(i31),
          Math.abs(i32),
          Math.abs(i33),
        ),
      )
    ) {
      return undefined;
    }
    return out.set(
      i00,
      i01,
      i02,
      i03,
      i10,
      i11,
      i12,
      i13,
      i20,
      i21,
      i22,
      i23,
      i30,
      i31,
      i32,
      i33,
    );
  }

  /**
   * Transforms (x, y, z, 1) and writes the point after division by w.
   * The output may be the input point. If w is zero or non-finite,
   * returns undefined and leaves the output unchanged.
   */
  transformPoint(point: Vector3Like, out: Vector3): Vector3 | undefined {
    const { x, y, z } = point;
    const m = this.#elements;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w === 0 || !Number.isFinite(w)) {
      return undefined;
    }
    return out.set(
      (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
      (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
      (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
    );
  }
}
