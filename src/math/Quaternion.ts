import { Matrix4, type MutableMatrix4, writeMatrix4 } from "./Matrix4";
import { type Vector3Like } from "./Vector3";

/** Four components that can be read by a quaternion operation. */
export interface QuaternionLike {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

abstract class QuaternionOperations implements QuaternionLike {
  constructor(
    public readonly x: number = 0,
    public readonly y: number = 0,
    public readonly z: number = 0,
    public readonly w: number = 1,
  ) {}

  /**
   * Returns a unit quaternion with the same rotation.
   * All-zero or non-finite components return Quaternion.IDENTITY.
   */
  normalize(): Quaternion {
    return this.#normalize();
  }

  /** Writes the unit quaternion to a reusable output, which may be the receiver. */
  normalizeInto(out: MutableQuaternion): MutableQuaternion {
    return this.#normalize(out);
  }

  #normalize(): Quaternion;
  #normalize(out: MutableQuaternion): MutableQuaternion;
  #normalize(out?: MutableQuaternion): Quaternion | MutableQuaternion {
    const maxComponent = this.#maxMagnitude();
    if (maxComponent === 0 || !Number.isFinite(maxComponent)) {
      return out ? out.set(0, 0, 0, 1) : Quaternion.IDENTITY;
    }

    // Rescale before squaring to handle very large and subnormal components.
    const x = this.x / maxComponent;
    const y = this.y / maxComponent;
    const z = this.z / maxComponent;
    const w = this.w / maxComponent;
    const length = Math.sqrt(x * x + y * y + z * z + w * w);
    return writeQuaternion(out, x / length, y / length, z / length, w / length);
  }

  /**
   * Returns the Hamilton product this × other, so the other rotation acts first.
   * The product is not normalized automatically.
   */
  multiply(other: QuaternionLike): Quaternion {
    return this.#multiply(other);
  }

  /** Writes the Hamilton product to a reusable output, which may be either operand. */
  multiplyInto(
    other: QuaternionLike,
    out: MutableQuaternion,
  ): MutableQuaternion {
    return this.#multiply(other, out);
  }

  #multiply(other: QuaternionLike): Quaternion;
  #multiply(other: QuaternionLike, out: MutableQuaternion): MutableQuaternion;
  #multiply(
    other: QuaternionLike,
    out?: MutableQuaternion,
  ): Quaternion | MutableQuaternion {
    const { x, y, z, w } = this;
    const { x: ox, y: oy, z: oz, w: ow } = other;
    return writeQuaternion(
      out,
      w * ox + x * ow + y * oz - z * oy,
      w * oy - x * oz + y * ow + z * ox,
      w * oz + x * oy - y * ox + z * ow,
      w * ow - x * ox - y * oy - z * oz,
    );
  }

  /**
   * Returns the rotation as an immutable matrix.
   * Non-unit quaternions are accepted. All-zero or non-finite components
   * produce the identity matrix.
   */
  toMatrix4(): Matrix4 {
    return this.#toMatrix4();
  }

  /** Writes the rotation into a caller-owned matrix. */
  toMatrix4Into(out: MutableMatrix4): MutableMatrix4 {
    return this.#toMatrix4(out);
  }

  #toMatrix4(): Matrix4;
  #toMatrix4(out: MutableMatrix4): MutableMatrix4;
  #toMatrix4(out?: MutableMatrix4): Matrix4 | MutableMatrix4 {
    const maxComponent = this.#maxMagnitude();
    if (maxComponent === 0 || !Number.isFinite(maxComponent)) {
      return out ? out.setIdentity() : Matrix4.IDENTITY;
    }

    const x = this.x / maxComponent;
    const y = this.y / maxComponent;
    const z = this.z / maxComponent;
    const w = this.w / maxComponent;
    const factor = 2 / (x * x + y * y + z * z + w * w);
    const xx = x * x * factor;
    const xy = x * y * factor;
    const xz = x * z * factor;
    const xw = x * w * factor;
    const yy = y * y * factor;
    const yz = y * z * factor;
    const yw = y * w * factor;
    const zz = z * z * factor;
    const zw = z * w * factor;

    // prettier-ignore
    return writeMatrix4(
      out,
      1 - yy - zz, xy + zw, xz - yw, 0,
      xy - zw, 1 - xx - zz, yz + xw, 0,
      xz + yw, yz - xw, 1 - xx - yy, 0,
      0, 0, 0, 1,
    );
  }

  #maxMagnitude(): number {
    return Math.max(
      Math.abs(this.x),
      Math.abs(this.y),
      Math.abs(this.z),
      Math.abs(this.w),
    );
  }
}

/** An immutable quaternion in (x, y, z, w) order, with w as the scalar part. */
export class Quaternion extends QuaternionOperations {
  declare private readonly immutable: void;
  static #identity: Quaternion | undefined;

  /** Shared read-only identity rotation (0, 0, 0, 1). */
  static get IDENTITY(): Quaternion {
    return (Quaternion.#identity ??= new Quaternion());
  }

  /** Creates a quaternion. With no arguments it represents the identity rotation. */
  constructor(x = 0, y = 0, z = 0, w = 1) {
    super(x, y, z, w);
    Object.freeze(this);
  }

  /**
   * Creates a right-handed rotation about an axis, with the angle in radians.
   * The axis may have any length. A zero axis, non-finite axis component or
   * non-finite angle produces the identity rotation.
   */
  static fromAxisAngle(axis: Vector3Like, angle: number): Quaternion {
    return Quaternion.#fromAxisAngle(axis, angle);
  }

  /** Writes the axis-angle rotation into a reusable output. */
  static fromAxisAngleInto(
    axis: Vector3Like,
    angle: number,
    out: MutableQuaternion,
  ): MutableQuaternion {
    return Quaternion.#fromAxisAngle(axis, angle, out);
  }

  static #fromAxisAngle(axis: Vector3Like, angle: number): Quaternion;
  static #fromAxisAngle(
    axis: Vector3Like,
    angle: number,
    out: MutableQuaternion,
  ): MutableQuaternion;
  static #fromAxisAngle(
    axis: Vector3Like,
    angle: number,
    out?: MutableQuaternion,
  ): Quaternion | MutableQuaternion {
    const { x, y, z } = axis;
    const maxComponent = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (
      maxComponent === 0 ||
      !Number.isFinite(maxComponent) ||
      !Number.isFinite(angle)
    ) {
      return out ? out.set(0, 0, 0, 1) : Quaternion.IDENTITY;
    }

    const scaledX = x / maxComponent;
    const scaledY = y / maxComponent;
    const scaledZ = z / maxComponent;
    const length = Math.sqrt(
      scaledX * scaledX + scaledY * scaledY + scaledZ * scaledZ,
    );
    const halfAngle = angle * 0.5;
    const scale = Math.sin(halfAngle) / length;
    return writeQuaternion(
      out,
      scaledX * scale,
      scaledY * scale,
      scaledZ * scale,
      Math.cos(halfAngle),
    );
  }
}

/** Writable quaternion components for reuse as an output. Defaults to identity. */
export class MutableQuaternion extends QuaternionOperations {
  declare x: number;
  declare y: number;
  declare z: number;
  declare w: number;

  /** Replaces all components and returns the same output. */
  set(x: number, y: number, z: number, w: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
    return this;
  }
}

function writeQuaternion(
  out: MutableQuaternion | undefined,
  x: number,
  y: number,
  z: number,
  w: number,
): Quaternion | MutableQuaternion {
  return out ? out.set(x, y, z, w) : new Quaternion(x, y, z, w);
}
