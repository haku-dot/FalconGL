import { expect, test } from "vitest";
import {
  Matrix4,
  MutableMatrix4,
  MutableQuaternion,
  MutableVector3,
  Quaternion,
  Vector3,
  type Vector3Like,
} from "../../src/index";

function expectRotation(
  actual: Matrix4 | MutableMatrix4,
  expected: Matrix4 | MutableMatrix4,
): void {
  const actualPoint = new MutableVector3();
  const expectedPoint = new MutableVector3();
  for (const point of [
    Vector3.ZERO,
    Vector3.UNIT_X,
    Vector3.UNIT_Y,
    Vector3.UNIT_Z,
  ]) {
    expect(actual.transformPointInto(point, actualPoint)).toBe(actualPoint);
    expect(expected.transformPointInto(point, expectedPoint)).toBe(
      expectedPoint,
    );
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

test("defaults to identity and stores immutable components", () => {
  expect(new Quaternion()).toEqual({ x: 0, y: 0, z: 0, w: 1 });
  const quaternion = new Quaternion(1, 2, 3, 4);
  expect(Reflect.set(quaternion, "x", 9)).toBe(false);
  expect(Reflect.set(quaternion, "y", 9)).toBe(false);
  expect(Reflect.set(quaternion, "z", 9)).toBe(false);
  expect(Reflect.set(quaternion, "w", 9)).toBe(false);
  expect(quaternion).toEqual({ x: 1, y: 2, z: 3, w: 4 });
});

test("shares the identity quaternion as a neutral multiplication operand", () => {
  const { IDENTITY } = Quaternion;
  const rotation = Quaternion.fromAxisAngle(Vector3.UNIT_Y, 0.8);

  expect(Quaternion.IDENTITY).toBe(IDENTITY);
  expect(IDENTITY).toEqual(new Quaternion());
  expect(Reflect.set(Quaternion, "IDENTITY", rotation)).toBe(false);
  expect(Reflect.set(IDENTITY, "w", 0)).toBe(false);
  expect(IDENTITY.multiply(rotation)).toEqual(rotation);
  expect(rotation.multiply(IDENTITY)).toEqual(rotation);
  expect(IDENTITY.normalize()).toEqual(IDENTITY);
  expectRotation(IDENTITY.toMatrix4(), Matrix4.IDENTITY);
});

test("normalizes across finite magnitudes without changing its input", () => {
  for (const magnitude of [1, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const quaternion = new Quaternion(
      magnitude,
      -magnitude,
      magnitude,
      magnitude,
    );
    const expected = new Quaternion(0.5, -0.5, 0.5, 0.5);
    const normalized = quaternion.normalize();
    expect(normalized).not.toBe(quaternion);
    expect(normalized).toEqual(expected);
    expect(Object.isFrozen(normalized)).toBe(true);
    expect(quaternion).toEqual(
      new Quaternion(magnitude, -magnitude, magnitude, magnitude),
    );
  }
});

test("rotates basis vectors in the same direction as Matrix4 axis rotations", () => {
  const angle = 0.8;
  const cases: [Vector3Like, Matrix4][] = [
    [Vector3.UNIT_X, Matrix4.fromRotationX(angle)],
    [{ x: 0, y: Number.MIN_VALUE, z: 0 }, Matrix4.fromRotationY(angle)],
    [{ x: 0, y: 0, z: Number.MAX_VALUE }, Matrix4.fromRotationZ(angle)],
  ];
  const out = new MutableMatrix4();

  for (const [axis, expected] of cases) {
    const quaternion = Quaternion.fromAxisAngle(axis, angle);
    expect(quaternion.toMatrix4Into(out.setTranslation(4, 5, 6))).toBe(out);
    expectRotation(out, expected);
    const value = quaternion.toMatrix4();
    expect(Object.isFrozen(value)).toBe(true);
    expectRotation(value, expected);
  }

  const axis = { x: 2, y: -3, z: 4 };
  Quaternion.fromAxisAngle(axis, angle).toMatrix4Into(out);
  const rotatedAxis = out.transformPoint(axis)!;
  expect(rotatedAxis.x).toBeCloseTo(axis.x, 12);
  expect(rotatedAxis.y).toBeCloseTo(axis.y, 12);
  expect(rotatedAxis.z).toBeCloseTo(axis.z, 12);
});

test("maps equivalent signs and finite scales to the same rotation", () => {
  const quaternion = new Quaternion(1, -1, 1, 1);
  const expected = quaternion.toMatrix4();
  const out = new MutableMatrix4();

  for (const magnitude of [-1, Number.MIN_VALUE, Number.MAX_VALUE]) {
    const scaled = new Quaternion(magnitude, -magnitude, magnitude, magnitude);
    expectRotation(scaled.toMatrix4Into(out), expected);
    expect(scaled).toEqual(
      new Quaternion(magnitude, -magnitude, magnitude, magnitude),
    );
  }
});

test("uses identity for degenerate inputs and overwrites prior output", () => {
  const matrix = new MutableMatrix4();
  const invalidRotations = [
    new Quaternion(0, 0, 0, 0),
    new Quaternion(0, 0, Infinity, 1),
    new Quaternion(0, 0, 0, NaN),
  ];

  for (const quaternion of invalidRotations) {
    expect(quaternion.normalize()).toBe(Quaternion.IDENTITY);
    expect(quaternion.toMatrix4()).toBe(Matrix4.IDENTITY);
    expectRotation(
      quaternion.toMatrix4Into(matrix.setScale(2, 3, 4)),
      Matrix4.IDENTITY,
    );
  }

  const invalidAxisAngles: [Vector3Like, number][] = [
    [Vector3.ZERO, 1],
    [{ x: NaN, y: 1, z: 0 }, 1],
    [Vector3.UNIT_X, Infinity],
  ];
  for (const [axis, angle] of invalidAxisAngles) {
    expect(Quaternion.fromAxisAngle(axis, angle)).toBe(Quaternion.IDENTITY);
  }
});

test("composes in Matrix4 order without changing either operand", () => {
  const xAngle = Math.PI / 2;
  const yAngle = -Math.PI / 2;
  const left = Quaternion.fromAxisAngle(Vector3.UNIT_X, xAngle);
  const right = Quaternion.fromAxisAngle(Vector3.UNIT_Y, yAngle);
  const xRotation = Matrix4.fromRotationX(xAngle);
  const yRotation = Matrix4.fromRotationY(yAngle);
  const expected = xRotation.multiply(yRotation);
  const reversed = yRotation.multiply(xRotation);
  const matrix = new MutableMatrix4();

  const result = left.multiply(right);
  expect(result).not.toBe(left);
  expect(result).not.toBe(right);
  expect(Object.isFrozen(result)).toBe(true);
  expectRotation(result.toMatrix4Into(matrix), expected);
  expectRotation(right.multiply(left).toMatrix4Into(matrix), reversed);
  expectRotation(left.toMatrix4Into(matrix), xRotation);
  expectRotation(right.toMatrix4Into(matrix), yRotation);

  const nonUnit = new Quaternion(0, 0, 0, 2);
  expect(nonUnit.multiply(nonUnit)).toEqual(new Quaternion(0, 0, 0, 4));
});

test("reuses quaternion outputs across rotation operations", () => {
  const angle = 0.8;
  const axis = Vector3.UNIT_Y;
  const rotation = Quaternion.fromAxisAngle(axis, angle);
  const out = new MutableQuaternion();

  expect(Quaternion.fromAxisAngleInto(axis, angle, out)).toBe(out);
  expect(out).toMatchObject(rotation);

  const left = new Quaternion(1, 2, 3, 4);
  expect(left.multiplyInto(out, out)).toBe(out);
  expect(out).toMatchObject(left.multiply(rotation));

  const normalized = out.normalize();
  expect(out.normalizeInto(out)).toBe(out);
  expect(out).toMatchObject(normalized);
  expectRotation(out.toMatrix4(), normalized.toMatrix4());
});

test("writes identity over a previously populated quaternion output", () => {
  const out = new MutableQuaternion(1, 2, 3, 4);
  expect(Quaternion.fromAxisAngleInto(Vector3.ZERO, 1, out)).toBe(out);
  expect(out).toMatchObject(Quaternion.IDENTITY);
  expect(
    new Quaternion(0, 0, Infinity, 1).normalizeInto(out.set(1, 2, 3, 4)),
  ).toBe(out);
  expect(out).toMatchObject(Quaternion.IDENTITY);
});
