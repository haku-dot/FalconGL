/**
 * A mutable three-dimensional vector with independently stored components.
 *
 * @remarks
 * Operations that produce a vector write into the receiver by default.
 * Pass an output vector to reuse its storage. The output may be either
 * operand, and the operation returns that same object.
 */
export class Vector3 {
  /** Creates a vector. Each omitted component defaults to zero. */
  constructor(
    public x: number = 0,
    public y: number = 0,
    public z: number = 0,
  ) {}

  /** Replaces the components of this vector and returns it. */
  set(x: number, y: number, z: number): Vector3 {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  /** Writes this vector plus the other vector to the output. */
  add(other: Vector3, out: Vector3 = this): Vector3 {
    return out.set(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  /** Writes this vector minus the other vector to the output. */
  subtract(other: Vector3, out: Vector3 = this): Vector3 {
    return out.set(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  /** Writes this vector multiplied by a scalar to the output. */
  scale(scalar: number, out: Vector3 = this): Vector3 {
    return out.set(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  /** Returns the dot product without changing either operand. */
  dot(other: Vector3): number {
    return this.x * other.x + this.y * other.y + this.z * other.z;
  }

  /** Writes the right-handed cross product of this vector and the other vector. */
  cross(other: Vector3, out: Vector3 = this): Vector3 {
    return out.set(
      this.y * other.z - this.z * other.y,
      this.z * other.x - this.x * other.z,
      this.x * other.y - this.y * other.x,
    );
  }

  /** Returns the Euclidean length without changing this vector. */
  length(): number {
    return Math.hypot(this.x, this.y, this.z);
  }

  /**
   * Writes a unit vector in the same direction to the output.
   * A zero-length vector writes (0, 0, 0) to the output.
   */
  normalize(out: Vector3 = this): Vector3 {
    // Scale first so finite components can be normalized even when their
    // original length would overflow or round to a subnormal value.
    const maxComponent = Math.max(
      Math.abs(this.x),
      Math.abs(this.y),
      Math.abs(this.z),
    );
    if (maxComponent === 0) {
      return out.set(0, 0, 0);
    }

    const x = this.x / maxComponent;
    const y = this.y / maxComponent;
    const z = this.z / maxComponent;
    const length = Math.hypot(x, y, z);
    return out.set(x / length, y / length, z / length);
  }
}
