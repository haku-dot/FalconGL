import { expect, test } from "vitest";
import { Vector3 } from "../../src/index";

test("constructs a zero vector by default and can replace its components", () => {
  const vector = new Vector3();
  expect(vector).toEqual({ x: 0, y: 0, z: 0 });
  expect(new Vector3(2)).toEqual({ x: 2, y: 0, z: 0 });
  expect(vector.set(1, 2, 3)).toBe(vector);
  expect(vector).toEqual({ x: 1, y: 2, z: 3 });
});

test("computes scalar results without modifying either operand", () => {
  const left = new Vector3(2, -3, 6);
  const right = new Vector3(4, 5, -2);

  expect(left.length()).toBe(7);
  expect(left.dot(right)).toBe(-19);
  expect(left).toEqual({ x: 2, y: -3, z: 6 });
  expect(right).toEqual({ x: 4, y: 5, z: -2 });
});

test.each([
  ["add", { x: 5, y: 0, z: 2 }],
  ["subtract", { x: -3, y: 4, z: 4 }],
  ["cross", { x: 4, y: 13, z: -10 }],
] as const)(
  "%s reuses an output and supports output aliasing",
  (operation, expected) => {
    const left = new Vector3(1, 2, 3);
    const right = new Vector3(4, -2, -1);
    const output = new Vector3();

    expect(left[operation](right, output)).toBe(output);
    expect(output).toEqual(expected);
    expect(left).toEqual({ x: 1, y: 2, z: 3 });
    expect(right).toEqual({ x: 4, y: -2, z: -1 });

    expect(left[operation](right)).toBe(left);
    expect(left).toEqual(expected);
    expect(right).toEqual({ x: 4, y: -2, z: -1 });

    left.set(1, 2, 3);
    expect(left[operation](right, right)).toBe(right);
    expect(right).toEqual(expected);
    expect(left).toEqual({ x: 1, y: 2, z: 3 });
  },
);

test("scales into a reusable output or in place", () => {
  const vector = new Vector3(1, -2, 3);
  const output = new Vector3();

  expect(vector.scale(-2, output)).toBe(output);
  expect(output).toEqual({ x: -2, y: 4, z: -6 });
  expect(vector).toEqual({ x: 1, y: -2, z: 3 });
  expect(vector.scale(3)).toBe(vector);
  expect(vector).toEqual({ x: 3, y: -6, z: 9 });
});

test("cross products with parallel, zero or identical operands are zero", () => {
  const vector = new Vector3(1, 2, 3);
  const zero = new Vector3();
  const output = new Vector3(3, 2, 1);

  expect(vector.dot(zero)).toBe(0);
  expect(vector.cross(new Vector3(2, 4, 6), output)).toEqual(zero);
  expect(vector.cross(zero, output)).toEqual(zero);
  expect(vector.cross(vector)).toBe(vector);
  expect(vector).toEqual(zero);
});

test("normalization supports output reuse and in-place updates", () => {
  const vector = new Vector3(3, 4, 0);
  const output = new Vector3();

  expect(vector.normalize(output)).toBe(output);
  expect(output).toEqual({ x: 0.6, y: 0.8, z: 0 });
  expect(output.length()).toBeCloseTo(1);
  expect(vector).toEqual({ x: 3, y: 4, z: 0 });
  expect(vector.normalize()).toBe(vector);
  expect(vector).toEqual(output);
});

test("normalizing zero clears an existing output", () => {
  const zero = new Vector3();
  const output = new Vector3(3, 4, 5);

  expect(zero.length()).toBe(0);
  expect(zero.normalize(output)).toBe(output);
  expect(output).toEqual(zero);
  expect(zero.normalize()).toEqual({ x: 0, y: 0, z: 0 });
});

test.each([Number.MIN_VALUE, Number.MAX_VALUE])(
  "can normalize components of magnitude %s",
  (component) => {
    const vector = new Vector3(component, component, 0).normalize();

    expect(vector.x).toBeCloseTo(Math.SQRT1_2);
    expect(vector.y).toBeCloseTo(Math.SQRT1_2);
    expect(vector.z).toBe(0);
    expect(vector.length()).toBeCloseTo(1);
  },
);

test("ZERO and ONE are shared, immutable operands", () => {
  const zero = Vector3.ZERO;
  const one = Vector3.ONE;

  expect(zero).toEqual({ x: 0, y: 0, z: 0 });
  expect(one).toEqual({ x: 1, y: 1, z: 1 });
  expect(Vector3.ZERO).toBe(zero);
  expect(Vector3.ONE).toBe(one);
  expect(Reflect.set(zero, "x", 2)).toBe(false);
  expect(Reflect.set(one, "z", 2)).toBe(false);
  expect(Reflect.set(Vector3, "ZERO", one)).toBe(false);
  expect(Reflect.set(Vector3, "ONE", zero)).toBe(false);

  const vector = new Vector3(2, 3, 4);
  expect(vector.add(zero)).toEqual({ x: 2, y: 3, z: 4 });
  expect(vector.dot(one)).toBe(9);
  expect(vector.subtract(one)).toEqual({ x: 1, y: 2, z: 3 });
  expect(vector.cross(one)).toEqual({ x: -1, y: 2, z: -1 });
});

test.each([
  ["UNIT_X", { x: 1, y: 0, z: 0 }, 2],
  ["UNIT_Y", { x: 0, y: 1, z: 0 }, 3],
  ["UNIT_Z", { x: 0, y: 0, z: 1 }, 4],
] as const)("%s is a shared, immutable unit operand", (name, expected, dot) => {
  const axis = Vector3[name];
  expect(axis).toEqual(expected);
  expect(Vector3[name]).toBe(axis);
  expect(Object.isFrozen(axis)).toBe(true);
  expect(Reflect.set(Vector3, name, Vector3.ZERO)).toBe(false);
  expect(new Vector3(2, 3, 4).dot(axis)).toBe(dot);
});
