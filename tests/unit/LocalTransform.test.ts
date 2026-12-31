import { expect, test, vi } from "vitest";
import { Quaternion, Vector3 } from "../../src/index";
import { LocalTransform } from "../../src/scene/LocalTransform";

test("composes scale, rotation and translation in column-vector order", () => {
  const transform = new LocalTransform();
  transform.position.set(5, 6, 7);
  const rotation = Quaternion.fromAxisAngle(Vector3.UNIT_Z, Math.PI / 2);
  transform.rotation.set(rotation.x, rotation.y, rotation.z, rotation.w);
  transform.scale.set(2, 3, 4);

  const point = transform
    .getLocalMatrix()
    .transformPoint(new Vector3(1, 2, 3))!;
  expect(point.x).toBeCloseTo(-1);
  expect(point.y).toBeCloseTo(8);
  expect(point.z).toBeCloseTo(19);
});

test("reuses the matrix and recomputes only after component edits", () => {
  const transform = new LocalTransform();
  const convert = vi.spyOn(transform.rotation, "toMatrix4Into");
  const matrix = transform.getLocalMatrix();
  expect(convert).toHaveBeenCalledTimes(1);
  expect(transform.getLocalMatrix()).toBe(matrix);
  expect(convert).toHaveBeenCalledTimes(1);

  transform.position.x = 4;
  expect(transform.getLocalMatrix()).toBe(matrix);
  expect(matrix.transformPoint(Vector3.ZERO)?.x).toBe(4);
  transform.rotation.z = 1;
  transform.getLocalMatrix();
  transform.scale.y = 2;
  transform.getLocalMatrix();
  expect(convert).toHaveBeenCalledTimes(4);
  transform.getLocalMatrix();
  expect(convert).toHaveBeenCalledTimes(4);
});

test("treats unchanged NaN components as unchanged", () => {
  const transform = new LocalTransform();
  const convert = vi.spyOn(transform.rotation, "toMatrix4Into");
  transform.rotation.x = NaN;
  transform.getLocalMatrix();
  transform.getLocalMatrix();
  expect(convert).toHaveBeenCalledTimes(1);
  const values = new Float64Array(16);
  transform.getLocalMatrix().writeTo(values);
  expect(Array.from(values)).toEqual(
    Array.from({ length: 16 }, (_, i) => (i % 5 === 0 ? 1 : 0)),
  );
});
