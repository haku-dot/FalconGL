import { expect, test } from "vitest";
import {
  Matrix4,
  MutableMatrix4,
  MutableVector3,
  Vector3,
  type Vector3Like,
} from "../../src/index";

function elements(matrix: Matrix4 | MutableMatrix4): Float64Array {
  const values = new Float64Array(16);
  matrix.writeTo(values);
  return values;
}

function expectPoint(
  actual: Vector3Like,
  x: number,
  y: number,
  z: number,
): void {
  expect(actual.x).toBeCloseTo(x, 12);
  expect(actual.y).toBeCloseTo(y, 12);
  expect(actual.z).toBeCloseTo(z, 12);
}

test("starts at identity, resets in place and copies column-major values", () => {
  const matrix = new MutableMatrix4();
  const identity = new Float64Array([
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  ]);
  expect(elements(matrix)).toEqual(identity);
  expect(elements(new Matrix4())).toEqual(identity);

  const buffer = new Float32Array(17).fill(-1);
  expect(matrix.setTranslation(4, 5, 6)).toBe(matrix);
  matrix.writeTo(buffer);
  expect(Array.from(buffer)).toEqual([
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 5, 6, 1, -1,
  ]);
  buffer[12] = 99;
  expect(elements(matrix)[12]).toBe(4);
  expect(matrix.setIdentity()).toBe(matrix);
  expect(elements(matrix)).toEqual(identity);
});

test("exposes shared identity and zero matrices as reusable operands", () => {
  const { IDENTITY, ZERO } = Matrix4;
  expect(Matrix4.IDENTITY).toBe(IDENTITY);
  expect(Matrix4.ZERO).toBe(ZERO);
  expect(elements(IDENTITY)).toEqual(elements(new Matrix4()));
  expect(elements(ZERO)).toEqual(new Float64Array(16));

  const matrix = Matrix4.fromTranslation(2, 3, 4);
  const out = new MutableMatrix4();
  matrix.multiplyInto(IDENTITY, out);
  expect(elements(out)).toEqual(elements(matrix));
  IDENTITY.multiplyInto(matrix, out);
  expect(elements(out)).toEqual(elements(matrix));
  matrix.multiplyInto(ZERO, out);
  expect(elements(out)).toEqual(elements(ZERO));
  ZERO.multiplyInto(matrix, out);
  expect(elements(out)).toEqual(elements(ZERO));
});

test("protects immutable matrices from writes, including JavaScript calls", () => {
  const { IDENTITY, ZERO } = Matrix4;
  const matrix = Matrix4.fromTranslation(2, 3, 4);

  expect(Object.isFrozen(matrix)).toBe(true);
  expect(Reflect.set(Matrix4, "IDENTITY", matrix)).toBe(false);
  expect(Reflect.set(Matrix4, "ZERO", matrix)).toBe(false);
  expect(() =>
    Reflect.apply(matrix.multiplyInto, matrix, [IDENTITY, ZERO]),
  ).toThrow(TypeError);
  expect(() => Reflect.apply(matrix.invertInto, matrix, [IDENTITY])).toThrow(
    TypeError,
  );
  expect(() => Reflect.apply(MutableMatrix4.prototype.set, matrix, [])).toThrow(
    TypeError,
  );
  expect(elements(IDENTITY)).toEqual(elements(new Matrix4()));
  expect(elements(ZERO)).toEqual(new Float64Array(16));
  expectPoint(matrix.transformPoint(Vector3.ZERO)!, 2, 3, 4);
});

test("copies elements without exposing internal storage to output subclasses", () => {
  class Buffer extends Float64Array {
    override set(source: ArrayLike<number>): void {
      Reflect.set(source, 0, 99);
      super.set(source);
    }
  }

  const matrix = new MutableMatrix4().setScale(2, 3, 4);
  const out = new Buffer(16);
  matrix.writeTo(out);
  expect(out[0]).toBe(2);
  expect(elements(matrix)[0]).toBe(2);
});

test("translates and scales points as values or using caller-owned output", () => {
  const point = new Vector3(1, 2, 3);
  const out = new MutableVector3();
  const matrix = Matrix4.fromTranslation(4, -2, 1);
  const translated = matrix.transformPoint(point);
  expect(translated).toEqual(new Vector3(5, 0, 4));
  expect(Object.isFrozen(translated)).toBe(true);
  expect(matrix.transformPointInto(point, out)).toBe(out);
  expectPoint(out, 5, 0, 4);
  expectPoint(point, 1, 2, 3);

  out.set(1, 2, 3);
  expect(Matrix4.fromScale(2, -3, 0.5).transformPointInto(out, out)).toBe(out);
  expectPoint(out, 2, -6, 1.5);
});

test.each([
  ["fromRotationX", "setRotationX", Vector3.UNIT_Y, [0, 0, 1]],
  ["fromRotationY", "setRotationY", Vector3.UNIT_Z, [1, 0, 0]],
  ["fromRotationZ", "setRotationZ", Vector3.UNIT_X, [0, 1, 0]],
] as const)(
  "%s follows the right-hand rule",
  (factory, setter, point, [x, y, z]) => {
    const matrix = Matrix4[factory](Math.PI / 2);
    expectPoint(matrix.transformPoint(point)!, x, y, z);
    expect(elements(new MutableMatrix4()[setter](Math.PI / 2))).toEqual(
      elements(matrix),
    );
  },
);

test("composes right to left and supports output aliasing either operand", () => {
  const translation = new MutableMatrix4().setTranslation(4, 5, 6);
  const scale = new MutableMatrix4().setScale(2, 3, 4);
  const product = new MutableMatrix4();
  const point = new Vector3(1, 2, 3);
  const out = new MutableVector3();

  const value = translation.multiply(scale);
  expect(Object.isFrozen(value)).toBe(true);
  expectPoint(value.transformPoint(point)!, 6, 11, 18);
  expect(translation.multiplyInto(scale, product)).toBe(product);
  product.transformPointInto(point, out);
  expectPoint(out, 6, 11, 18);

  scale.multiplyInto(translation, product).transformPointInto(point, out);
  expectPoint(out, 10, 21, 36);
  expect(elements(translation)).toEqual(
    elements(Matrix4.fromTranslation(4, 5, 6)),
  );
  expect(elements(scale)).toEqual(elements(Matrix4.fromScale(2, 3, 4)));

  expect(translation.multiplyInto(scale, translation)).toBe(translation);
  translation.transformPointInto(point, out);
  expectPoint(out, 6, 11, 18);

  translation.setTranslation(4, 5, 6);
  expect(translation.multiplyInto(scale, scale)).toBe(scale);
  scale.transformPointInto(point, out);
  expectPoint(out, 6, 11, 18);

  expect(translation.multiplyInto(translation, translation)).toBe(translation);
  translation.transformPointInto(point, out);
  expectPoint(out, 9, 12, 15);
});

test("divides by homogeneous w and preserves the output at w = 0", () => {
  // prettier-ignore
  const matrix = new Matrix4(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 1,
    0, 0, 0, 0,
  );
  const out = new MutableVector3();
  expect(matrix.transformPointInto(new Vector3(6, 8, 2), out)).toBe(out);
  expectPoint(out, 3, 4, 1);
  const invalid = new Vector3(6, 8, 0);
  expect(matrix.transformPointInto(invalid, out)).toBeUndefined();
  expect(matrix.transformPoint(invalid)).toBeUndefined();
  expectPoint(out, 3, 4, 1);
});

test("inverts a composed affine transform and round-trips a point in place", () => {
  const matrix = new MutableMatrix4().setTranslation(7, 4, -3);
  matrix.multiplyInto(Matrix4.fromRotationY(Math.PI / 3), matrix);
  matrix.multiplyInto(Matrix4.fromScale(2, 0.5, -4), matrix);
  const point = new MutableVector3(-2, 3, 5);
  matrix.transformPointInto(point, point);

  expect(matrix.invertInto(matrix)).toBe(matrix);
  expect(matrix.transformPointInto(point, point)).toBe(point);
  expectPoint(point, -2, 3, 5);
});

test("inverts a dense projective matrix on both sides", () => {
  // prettier-ignore
  const matrix = new Matrix4(
    5, -2, 3, 1,
    2, 6, -1, 2,
    1, 3, 4, -1,
    4, 1, -2, 5,
  );
  const original = elements(matrix);
  const inverse = new MutableMatrix4();
  const product = new MutableMatrix4();
  const identity = elements(new Matrix4());

  const value = matrix.invert()!;
  expect(Object.isFrozen(value)).toBe(true);
  expect(matrix.invertInto(inverse)).toBe(inverse);
  expect(elements(inverse)).toEqual(elements(value));
  expect(elements(matrix)).toEqual(original);
  for (const result of [
    elements(matrix.multiplyInto(inverse, product)),
    elements(inverse.multiplyInto(matrix, product)),
  ]) {
    result.forEach((value, index) =>
      expect(value).toBeCloseTo(identity[index]!, 12),
    );
  }
});

test("inverts a matrix whose determinant has an overflowing reciprocal", () => {
  const value = 2 ** -260;
  // prettier-ignore
  const matrix = new Matrix4(
    value, 0, 0, 0,
    0, value, 0, 0,
    0, 0, value, 0,
    0, 0, 0, value,
  );
  const inverse = new MutableMatrix4();

  expect(matrix.invertInto(inverse)).toBe(inverse);
  expect(elements(matrix.multiplyInto(inverse, inverse))).toEqual(
    elements(new Matrix4()),
  );
});

test.each([0, Number.MIN_VALUE, Number.POSITIVE_INFINITY])(
  "leaves both outputs unchanged when a scale of %s cannot be inverted",
  (scale) => {
    const matrix = new MutableMatrix4().setScale(1, scale, 2);
    const original = elements(matrix);
    const out = new MutableMatrix4().setTranslation(7, 8, 9);
    const originalOutput = elements(out);

    expect(matrix.invertInto(out)).toBeUndefined();
    expect(elements(out)).toEqual(originalOutput);
    expect(matrix.invert()).toBeUndefined();
    expect(matrix.invertInto(matrix)).toBeUndefined();
    expect(elements(matrix)).toEqual(original);
  },
);
