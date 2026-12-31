import { expect, test } from "vitest";
import {
  Matrix4,
  Quaternion,
  Vector3,
  type Vector3Like,
} from "../../src/index";

function expectRotation(actual: Matrix4, expected: Matrix4): void {
  const actualPoint = new Vector3();
  const expectedPoint = new Vector3();
  for (const point of [
    Vector3.ZERO,
    Vector3.UNIT_X,
    Vector3.UNIT_Y,
    Vector3.UNIT_Z,
  ]) {
    expect(actual.transformPoint(point, actualPoint)).toBe(actualPoint);
    expect(expected.transformPoint(point, expectedPoint)).toBe(expectedPoint);
    expect(actualPoint.x).toBeCloseTo(expectedPoint.x, 12);
    expect(actualPoint.y).toBeCloseTo(expectedPoint.y, 12);
    expect(actualPoint.z).toBeCloseTo(expectedPoint.z, 12);
  }
  const elements = new Float64Array(16);
  actual.writeTo(elements);
  expect([elements[3], elements[7], elements[11], elements[15]]).toEqual([
    0, 0, 0, 1,
  ]);
}

test("starts at identity, sets components and resets in place", () => {
  const quaternion = new Quaternion();
  expect(quaternion).toEqual({ x: 0, y: 0, z: 0, w: 1 });
  expect(quaternion.set(1, 2, 3, 4)).toBe(quaternion);
  expect(quaternion).toEqual({ x: 1, y: 2, z: 3, w: 4 });
  expect(quaternion.setIdentity()).toBe(quaternion);
  expect(quaternion).toEqual(new Quaternion());
});

test("shares and protects the identity quaternion while supporting reusable outputs", () => {
  const { IDENTITY } = Quaternion;
  const rotation = new Quaternion().setFromAxisAngle(Vector3.UNIT_Y, 0.8);
  const out = new Quaternion();

  expect(Quaternion.IDENTITY).toBe(IDENTITY);
  expect(IDENTITY).toEqual(new Quaternion());
  expect(Reflect.set(Quaternion, "IDENTITY", rotation)).toBe(false);
  expect(Reflect.set(IDENTITY, "w", 0)).toBe(false);
  expect(() => IDENTITY.set(1, 2, 3, 4)).toThrow(TypeError);
  expect(() => rotation.multiply(IDENTITY, IDENTITY)).toThrow(TypeError);

  expect(IDENTITY.multiply(rotation, out)).toBe(out);
  expect(out).toEqual(rotation);
  expect(rotation.multiply(IDENTITY, out)).toBe(out);
  expect(out).toEqual(rotation);
  expect(IDENTITY.normalize(out)).toBe(out);
  expect(out).toEqual(IDENTITY);
  expectRotation(IDENTITY.toMatrix4(new Matrix4()), Matrix4.IDENTITY);
});

test("normalizes in place or into a separate output across finite magnitudes", () => {
  for (const magnitude of [1, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const quaternion = new Quaternion(
      magnitude,
      -magnitude,
      magnitude,
      magnitude,
    );
    const expected = new Quaternion(0.5, -0.5, 0.5, 0.5);
    const out = new Quaternion();

    expect(quaternion.normalize(out)).toBe(out);
    expect(out).toEqual(expected);
    expect(quaternion).toEqual(
      new Quaternion(magnitude, -magnitude, magnitude, magnitude),
    );
    expect(quaternion.normalize()).toBe(quaternion);
    expect(quaternion).toEqual(expected);
  }
});

test("rotates basis vectors in the same direction as Matrix4 axis rotations", () => {
  const angle = 0.8;
  const cases: [Vector3Like, Matrix4][] = [
    [Vector3.UNIT_X, new Matrix4().setRotationX(angle)],
    [{ x: 0, y: Number.MIN_VALUE, z: 0 }, new Matrix4().setRotationY(angle)],
    [{ x: 0, y: 0, z: Number.MAX_VALUE }, new Matrix4().setRotationZ(angle)],
  ];
  const quaternion = new Quaternion();
  const out = new Matrix4();

  for (const [axis, expected] of cases) {
    expect(quaternion.setFromAxisAngle(axis, angle)).toBe(quaternion);
    expect(quaternion.toMatrix4(out.setTranslation(4, 5, 6))).toBe(out);
    expectRotation(out, expected);
  }

  const axis = { x: 2, y: -3, z: 4 };
  quaternion.setFromAxisAngle(axis, angle).toMatrix4(out);
  const rotatedAxis = out.transformPoint(axis, new Vector3())!;
  expect(rotatedAxis.x).toBeCloseTo(axis.x, 12);
  expect(rotatedAxis.y).toBeCloseTo(axis.y, 12);
  expect(rotatedAxis.z).toBeCloseTo(axis.z, 12);
});

test("maps equivalent signs and finite scales to the same rotation", () => {
  const quaternion = new Quaternion(1, -1, 1, 1);
  const expected = quaternion.toMatrix4(new Matrix4());
  const out = new Matrix4();

  for (const magnitude of [-1, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const scaled = new Quaternion(magnitude, -magnitude, magnitude, magnitude);
    expectRotation(scaled.toMatrix4(out), expected);
    expect(scaled).toEqual(
      new Quaternion(magnitude, -magnitude, magnitude, magnitude),
    );
  }
});

test("uses identity for degenerate inputs and overwrites prior output", () => {
  const identity = new Quaternion();
  const out = new Quaternion();
  const matrix = new Matrix4();
  const invalidRotations = [
    new Quaternion(0, 0, 0, 0),
    new Quaternion(0, 0, Infinity, 1),
    new Quaternion(0, 0, 0, NaN),
  ];

  for (const quaternion of invalidRotations) {
    expect(quaternion.normalize(out.set(1, 2, 3, 4))).toBe(out);
    expect(out).toEqual(identity);
    expectRotation(
      quaternion.toMatrix4(matrix.setScale(2, 3, 4)),
      Matrix4.IDENTITY,
    );
  }

  const invalidAxisAngles: [Vector3Like, number][] = [
    [Vector3.ZERO, 1],
    [{ x: NaN, y: 1, z: 0 }, 1],
    [Vector3.UNIT_X, Infinity],
  ];
  for (const [axis, angle] of invalidAxisAngles) {
    expect(out.set(1, 2, 3, 4).setFromAxisAngle(axis, angle)).toEqual(identity);
  }
});

test("composes in Matrix4 order and supports reusing either operand", () => {
  const xAngle = Math.PI / 2;
  const yAngle = -Math.PI / 2;
  const left = new Quaternion().setFromAxisAngle(Vector3.UNIT_X, xAngle);
  const right = new Quaternion().setFromAxisAngle(Vector3.UNIT_Y, yAngle);
  const xRotation = new Matrix4().setRotationX(xAngle);
  const yRotation = new Matrix4().setRotationY(yAngle);
  const expected = xRotation.multiply(yRotation, new Matrix4());
  const reversed = yRotation.multiply(xRotation, new Matrix4());
  const out = new Quaternion();
  const matrix = new Matrix4();

  expect(left.multiply(right, out)).toBe(out);
  expectRotation(out.toMatrix4(matrix), expected);
  expectRotation(right.multiply(left, out).toMatrix4(matrix), reversed);
  expectRotation(left.toMatrix4(matrix), xRotation);
  expectRotation(right.toMatrix4(matrix), yRotation);

  expect(left.multiply(right, right)).toBe(right);
  expectRotation(right.toMatrix4(matrix), expected);
  right.setFromAxisAngle(Vector3.UNIT_Y, yAngle);
  expect(left.multiply(right)).toBe(left);
  expectRotation(left.toMatrix4(matrix), expected);

  const nonUnit = new Quaternion(0, 0, 0, 2);
  expect(nonUnit.multiply(nonUnit)).toEqual(new Quaternion(0, 0, 0, 4));
});
