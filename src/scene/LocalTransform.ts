import { MutableMatrix4 } from "../math/Matrix4";
import { MutableQuaternion } from "../math/Quaternion";
import { MutableVector3 } from "../math/Vector3";

/** Local transform storage for a scene member. Components may be edited directly. */
export class LocalTransform {
  readonly position = new MutableVector3();
  readonly rotation = new MutableQuaternion();
  readonly scale = new MutableVector3(1, 1, 1);

  readonly #matrix = new MutableMatrix4();
  readonly #rotationElements = new Float64Array(16);
  readonly #previous = new Float64Array(10);
  #initialized = false;

  /**
   * Returns borrowed, read-only matrix operations. The result is updated on the
   * next read after a component edit. Composition applies scale, rotation, then
   * translation using column vectors.
   */
  getLocalMatrix(): Pick<
    MutableMatrix4,
    "writeTo" | "transformPoint" | "transformPointInto"
  > {
    const { x: px, y: py, z: pz } = this.position;
    const { x: qx, y: qy, z: qz, w: qw } = this.rotation;
    const { x: sx, y: sy, z: sz } = this.scale;
    const p = this.#previous;
    if (
      this.#initialized &&
      Object.is(p[0], px) &&
      Object.is(p[1], py) &&
      Object.is(p[2], pz) &&
      Object.is(p[3], qx) &&
      Object.is(p[4], qy) &&
      Object.is(p[5], qz) &&
      Object.is(p[6], qw) &&
      Object.is(p[7], sx) &&
      Object.is(p[8], sy) &&
      Object.is(p[9], sz)
    ) {
      return this.#matrix;
    }

    // Quaternion conversion handles non-unit and degenerate rotations.
    this.rotation.toMatrix4Into(this.#matrix);
    const r = this.#rotationElements;
    this.#matrix.writeTo(r);
    // prettier-ignore
    this.#matrix.set(
      r[0]! * sx, r[1]! * sx, r[2]! * sx, 0,
      r[4]! * sy, r[5]! * sy, r[6]! * sy, 0,
      r[8]! * sz, r[9]! * sz, r[10]! * sz, 0,
      px, py, pz, 1,
    );
    p[0] = px;
    p[1] = py;
    p[2] = pz;
    p[3] = qx;
    p[4] = qy;
    p[5] = qz;
    p[6] = qw;
    p[7] = sx;
    p[8] = sy;
    p[9] = sz;
    this.#initialized = true;
    return this.#matrix;
  }
}
