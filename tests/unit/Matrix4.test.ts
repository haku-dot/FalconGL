import { expect, test } from "vitest";
import { Matrix4, Vector3 } from "../../src/index";

function elements(matrix: Matrix4): number[] {
  const values = new Float64Array(16);
  matrix.writeTo(values);
  return Array.from(values);
}

function expectPoint(actual: Vector3, x: number, y: number, z: number): void {
  expect(actual.x).toBeCloseTo(x, 12);
  expect(actual.y).toBeCloseTo(y, 12);
  expect(actual.z).toBeCloseTo(z, 12);
}

test("starts at identity, resets in place and copies column-major values", () => {
  const matrix = new Matrix4();
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  expect(elements(matrix)).toEqual(identity);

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

test("translates and scales known points using caller-owned output", () => {
  const point = new Vector3(1, 2, 3);
  const out = new Vector3();
  const matrix = new Matrix4();
  expect(matrix.setTranslation(4, -2, 1).transformPoint(point, out)).toBe(out);
  expectPoint(out, 5, 0, 4);
  expectPoint(point, 1, 2, 3);

  expect(matrix.setScale(2, -3, 0.5).transformPoint(point, point)).toBe(point);
  expectPoint(point, 2, -6, 1.5);
});

test.each([
  ["setRotationX", Vector3.UNIT_Y, [0, 0, 1]],
  ["setRotationY", Vector3.UNIT_Z, [1, 0, 0]],
  ["setRotationZ", Vector3.UNIT_X, [0, 1, 0]],
] as const)("%s follows the right-hand rule", (rotation, point, [x, y, z]) => {
  const out = new Vector3();
  expect(new Matrix4()[rotation](Math.PI / 2).transformPoint(point, out)).toBe(
    out,
  );
  expectPoint(out, x, y, z);
});

test("composes right to left and supports output aliasing either operand", () => {
  const translation = new Matrix4().setTranslation(4, 5, 6);
  const scale = new Matrix4().setScale(2, 3, 4);
  const product = new Matrix4();
  const point = new Vector3(1, 2, 3);
  const out = new Vector3();

  expect(translation.multiply(scale, product)).toBe(product);
  product.transformPoint(point, out);
  expectPoint(out, 6, 11, 18);

  scale.multiply(translation, product).transformPoint(point, out);
  expectPoint(out, 10, 21, 36);
  expect(elements(translation)).toEqual(
    elements(new Matrix4().setTranslation(4, 5, 6)),
  );
  expect(elements(scale)).toEqual(elements(new Matrix4().setScale(2, 3, 4)));

  expect(translation.multiply(scale)).toBe(translation);
  translation.transformPoint(point, out);
  expectPoint(out, 6, 11, 18);

  translation.setTranslation(4, 5, 6);
  expect(translation.multiply(scale, scale)).toBe(scale);
  scale.transformPoint(point, out);
  expectPoint(out, 6, 11, 18);

  expect(translation.multiply(translation, translation)).toBe(translation);
  translation.transformPoint(point, out);
  expectPoint(out, 9, 12, 15);
});

test("divides by homogeneous w and preserves the output at w = 0", () => {
  const matrix = new Matrix4().set(
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    1,
    0,
    0,
    0,
    0,
  );
  const out = new Vector3();
  expect(matrix.transformPoint(new Vector3(6, 8, 2), out)).toBe(out);
  expectPoint(out, 3, 4, 1);
  expect(matrix.transformPoint(new Vector3(6, 8, 0), out)).toBeUndefined();
  expectPoint(out, 3, 4, 1);
});

test("inverts a composed affine transform and round-trips a point in place", () => {
  const matrix = new Matrix4()
    .setTranslation(7, 4, -3)
    .multiply(new Matrix4().setRotationY(Math.PI / 3))
    .multiply(new Matrix4().setScale(2, 0.5, -4));
  const point = new Vector3(-2, 3, 5);
  matrix.transformPoint(point, point);

  expect(matrix.invert()).toBe(matrix);
  expect(matrix.transformPoint(point, point)).toBe(point);
  expectPoint(point, -2, 3, 5);
});

test("inverts a dense projective matrix on both sides", () => {
  const matrix = new Matrix4().set(
    5,
    -2,
    3,
    1,
    2,
    6,
    -1,
    2,
    1,
    3,
    4,
    -1,
    4,
    1,
    -2,
    5,
  );
  const original = elements(matrix);
  const inverse = new Matrix4();
  const product = new Matrix4();
  const identity = elements(new Matrix4());

  expect(matrix.invert(inverse)).toBe(inverse);
  expect(elements(matrix)).toEqual(original);
  for (const result of [
    elements(matrix.multiply(inverse, product)),
    elements(inverse.multiply(matrix, product)),
  ]) {
    result.forEach((value, index) =>
      expect(value).toBeCloseTo(identity[index]!, 12),
    );
  }
});

test.each([0, Number.MIN_VALUE, Number.POSITIVE_INFINITY])(
  "leaves both outputs unchanged when a scale of %s cannot be inverted",
  (scale) => {
    const matrix = new Matrix4().setScale(1, scale, 2);
    const original = elements(matrix);
    const out = new Matrix4().setTranslation(7, 8, 9);
    const originalOutput = elements(out);

    expect(matrix.invert(out)).toBeUndefined();
    expect(elements(out)).toEqual(originalOutput);
    expect(matrix.invert()).toBeUndefined();
    expect(elements(matrix)).toEqual(original);
  },
);
