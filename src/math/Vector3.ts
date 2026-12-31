/** Three components that can be read by a vector operation. */
export interface Vector3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

abstract class Vector3Operations implements Vector3Like {
  constructor(
    public readonly x: number = 0,
    public readonly y: number = 0,
    public readonly z: number = 0,
  ) {}

  /** Returns the sum of this vector and the other vector. */
  add(other: Vector3Like): Vector3 {
    return new Vector3(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  /** Writes this vector plus the other vector to the output. */
  addInto(other: Vector3Like, out: MutableVector3): MutableVector3 {
    return out.set(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  /** Returns the difference between this vector and the other vector. */
  subtract(other: Vector3Like): Vector3 {
    return new Vector3(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  /** Writes this vector minus the other vector to the output. */
  subtractInto(other: Vector3Like, out: MutableVector3): MutableVector3 {
    return out.set(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  /** Returns this vector multiplied by a scalar. */
  scale(scalar: number): Vector3 {
    return new Vector3(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  /** Writes this vector multiplied by a scalar to the output. */
  scaleInto(scalar: number, out: MutableVector3): MutableVector3 {
    return out.set(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  /** Returns the dot product without changing either operand. */
  dot(other: Vector3Like): number {
    return this.x * other.x + this.y * other.y + this.z * other.z;
  }

  /** Returns the right-handed cross product of this vector and the other vector. */
  cross(other: Vector3Like): Vector3 {
    return this.#cross(other);
  }

  /** Writes the right-handed cross product to the output. */
  crossInto(other: Vector3Like, out: MutableVector3): MutableVector3 {
    return this.#cross(other, out);
  }

  #cross(other: Vector3Like): Vector3;
  #cross(other: Vector3Like, out: MutableVector3): MutableVector3;
  #cross(other: Vector3Like, out?: MutableVector3): Vector3 | MutableVector3 {
    const x = this.y * other.z - this.z * other.y;
    const y = this.z * other.x - this.x * other.z;
    const z = this.x * other.y - this.y * other.x;
    return out ? out.set(x, y, z) : new Vector3(x, y, z);
  }

  /** Returns the Euclidean length without changing this vector. */
  length(): number {
    return Math.hypot(this.x, this.y, this.z);
  }

  /**
   * Returns a unit vector in the same direction, or Vector3.ZERO for zero length.
   */
  normalize(): Vector3 {
    return this.#normalize();
  }

  /** Writes the unit vector to the output, or (0, 0, 0) for zero length. */
  normalizeInto(out: MutableVector3): MutableVector3 {
    return this.#normalize(out);
  }

  #normalize(): Vector3;
  #normalize(out: MutableVector3): MutableVector3;
  #normalize(out?: MutableVector3): Vector3 | MutableVector3 {
    // Scale first so finite components can be normalized even when their
    // original length would overflow or round to a subnormal value.
    const maxComponent = Math.max(
      Math.abs(this.x),
      Math.abs(this.y),
      Math.abs(this.z),
    );
    if (maxComponent === 0) {
      return out ? out.set(0, 0, 0) : Vector3.ZERO;
    }

    const x = this.x / maxComponent;
    const y = this.y / maxComponent;
    const z = this.z / maxComponent;
    const length = Math.hypot(x, y, z);
    return out
      ? out.set(x / length, y / length, z / length)
      : new Vector3(x / length, y / length, z / length);
  }
}

/** An immutable three-dimensional vector. */
export class Vector3 extends Vector3Operations {
  declare private readonly immutable: void;

  /** Shared zero vector. */
  static get ZERO(): Vector3 {
    return ZERO;
  }

  /** Shared vector with all components set to one. */
  static get ONE(): Vector3 {
    return ONE;
  }

  /** Shared unit vector along the positive X axis. */
  static get UNIT_X(): Vector3 {
    return UNIT_X;
  }

  /** Shared unit vector along the positive Y axis. */
  static get UNIT_Y(): Vector3 {
    return UNIT_Y;
  }

  /** Shared unit vector along the positive Z axis. */
  static get UNIT_Z(): Vector3 {
    return UNIT_Z;
  }

  /** Creates a vector. Each omitted component defaults to zero. */
  constructor(x = 0, y = 0, z = 0) {
    super(x, y, z);
    Object.freeze(this);
  }
}

const ZERO = new Vector3();
const ONE = new Vector3(1, 1, 1);
const UNIT_X = new Vector3(1, 0, 0);
const UNIT_Y = new Vector3(0, 1, 0);
const UNIT_Z = new Vector3(0, 0, 1);

/** Writable three-dimensional vector for reuse as an output. Defaults to zero. */
export class MutableVector3 extends Vector3Operations {
  declare x: number;
  declare y: number;
  declare z: number;

  /** Replaces all components and returns the same output. */
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
}
