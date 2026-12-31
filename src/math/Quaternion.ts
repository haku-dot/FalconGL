import { type Matrix4 } from "./Matrix4";
import { type Vector3Like } from "./Vector3";

/** An immutable quaternion in (x, y, z, w) order, with w as the scalar part. */
export class Quaternion {
  static #identity: Quaternion | undefined;

  /** Shared read-only identity rotation (0, 0, 0, 1). */
  static get IDENTITY(): Quaternion {
    return (Quaternion.#identity ??= new Quaternion());
  }

  /** Creates a quaternion. With no arguments it represents the identity rotation. */
  constructor(
    public readonly x: number = 0,
    public readonly y: number = 0,
    public readonly z: number = 0,
    public readonly w: number = 1,
  ) {
    Object.freeze(this);
  }

  /**
   * Creates a right-handed rotation about an axis, with the angle in radians.
   * The axis may have any length. A zero axis, non-finite axis component or
   * non-finite angle produces the identity rotation.
   */
  static fromAxisAngle(axis: Vector3Like, angle: number): Quaternion {
    const { x, y, z } = axis;
    const maxComponent = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (
      maxComponent === 0 ||
      !Number.isFinite(maxComponent) ||
      !Number.isFinite(angle)
    ) {
      return Quaternion.IDENTITY;
    }

    const scaledX = x / maxComponent;
    const scaledY = y / maxComponent;
    const scaledZ = z / maxComponent;
    const length = Math.sqrt(
      scaledX * scaledX + scaledY * scaledY + scaledZ * scaledZ,
    );
    const halfAngle = angle * 0.5;
    const scale = Math.sin(halfAngle) / length;
    return new Quaternion(
      scaledX * scale,
      scaledY * scale,
      scaledZ * scale,
      Math.cos(halfAngle),
    );
  }

  /**
   * Returns a unit quaternion with the same rotation.
   * All-zero or non-finite components return Quaternion.IDENTITY.
   */
  normalize(): Quaternion {
    const maxComponent = this.#maxMagnitude();
    if (maxComponent === 0 || !Number.isFinite(maxComponent)) {
      return Quaternion.IDENTITY;
    }

    // Rescale before squaring to handle very large and subnormal components.
    const x = this.x / maxComponent;
    const y = this.y / maxComponent;
    const z = this.z / maxComponent;
    const w = this.w / maxComponent;
    const length = Math.sqrt(x * x + y * y + z * z + w * w);
    return new Quaternion(x / length, y / length, z / length, w / length);
  }

  /**
   * Returns the Hamilton product this × other, so the other rotation acts first.
   * The product is not normalized automatically.
   */
  multiply(other: Quaternion): Quaternion {
    const { x, y, z, w } = this;
    const { x: ox, y: oy, z: oz, w: ow } = other;
    return new Quaternion(
      w * ox + x * ow + y * oz - z * oy,
      w * oy - x * oz + y * ow + z * ox,
      w * oz + x * oy - y * ox + z * ow,
      w * ow - x * ox - y * oy - z * oz,
    );
  }

  /**
   * Writes the rotation to a caller-owned matrix without changing this quaternion.
   * Non-unit quaternions are accepted. All-zero or non-finite components write
   * the identity matrix.
   */
  toMatrix4(out: Matrix4): Matrix4 {
    const maxComponent = this.#maxMagnitude();
    if (maxComponent === 0 || !Number.isFinite(maxComponent)) {
      return out.setIdentity();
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
    return out.set(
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
