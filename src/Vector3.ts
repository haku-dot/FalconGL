/** Three components that can be read by a vector operation. */
export interface Vector3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const ZERO: Vector3Like = Object.freeze({ x: 0, y: 0, z: 0 });
const ONE: Vector3Like = Object.freeze({ x: 1, y: 1, z: 1 });
const UNIT_X: Vector3Like = Object.freeze({ x: 1, y: 0, z: 0 });
const UNIT_Y: Vector3Like = Object.freeze({ x: 0, y: 1, z: 0 });
const UNIT_Z: Vector3Like = Object.freeze({ x: 0, y: 0, z: 1 });

/**
 * A mutable three-dimensional vector with independently stored components.
 *
 * @remarks
 * Operations that produce a vector write into the receiver by default.
 * Pass a writable output vector to reuse its storage. It may alias a writable
 * operand, and the operation returns that same output object.
 */
export class Vector3 implements Vector3Like {
  /** Shared read-only components (0, 0, 0). */
  static get ZERO(): Vector3Like {
    return ZERO;
  }

  /** Shared read-only components (1, 1, 1). */
  static get ONE(): Vector3Like {
    return ONE;
  }

  /** Shared read-only unit components along the positive X axis (1, 0, 0). */
  static get UNIT_X(): Vector3Like {
    return UNIT_X;
  }

  /** Shared read-only unit components along the positive Y axis (0, 1, 0). */
  static get UNIT_Y(): Vector3Like {
    return UNIT_Y;
  }

  /** Shared read-only unit components along the positive Z axis (0, 0, 1). */
  static get UNIT_Z(): Vector3Like {
    return UNIT_Z;
  }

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
  add(other: Vector3Like, out: Vector3 = this): Vector3 {
    return out.set(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  /** Writes this vector minus the other vector to the output. */
  subtract(other: Vector3Like, out: Vector3 = this): Vector3 {
    return out.set(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  /** Writes this vector multiplied by a scalar to the output. */
  scale(scalar: number, out: Vector3 = this): Vector3 {
    return out.set(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  /** Returns the dot product without changing either operand. */
  dot(other: Vector3Like): number {
    return this.x * other.x + this.y * other.y + this.z * other.z;
  }

  /** Writes the right-handed cross product of this vector and the other vector. */
  cross(other: Vector3Like, out: Vector3 = this): Vector3 {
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
