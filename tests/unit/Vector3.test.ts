import { expect, test } from "vitest";
import { MutableVector3, Vector3 } from "../../src/index";

test("constructs a zero vector by default with immutable components", () => {
  const vector = new Vector3();
  expect(vector).toEqual({ x: 0, y: 0, z: 0 });
  expect(new Vector3(2)).toEqual({ x: 2, y: 0, z: 0 });
  expect(Reflect.set(vector, "x", 1)).toBe(false);
  expect(Object.isFrozen(vector)).toBe(true);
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
  ["add", "addInto", { x: 5, y: 0, z: 2 }],
  ["subtract", "subtractInto", { x: -3, y: 4, z: 4 }],
  ["cross", "crossInto", { x: 4, y: 13, z: -10 }],
] as const)(
  "%s returns a value and %s reuses an output",
  (operation, operationInto, expected) => {
    const left = new Vector3(1, 2, 3);
    const right = new Vector3(4, -2, -1);
    const output = new MutableVector3();

    const value = left[operation](right);
    expect(value).toEqual(expected);
    expect(Object.isFrozen(value)).toBe(true);

    expect(left[operationInto](right, output)).toBe(output);
    expect(output).toEqual(expected);
    expect(left).toEqual({ x: 1, y: 2, z: 3 });
    expect(right).toEqual({ x: 4, y: -2, z: -1 });

    output.set(1, 2, 3);
    expect(output[operationInto](right, output)).toBe(output);
    expect(output).toEqual(expected);

    output.set(4, -2, -1);
    expect(left[operationInto](output, output)).toBe(output);
    expect(output).toEqual(expected);
  },
);

test("scales without changing the input or into a reusable output", () => {
  const vector = new Vector3(1, -2, 3);
  const output = new MutableVector3();

  expect(vector.scale(-2)).toEqual({ x: -2, y: 4, z: -6 });
  expect(vector.scaleInto(-2, output)).toBe(output);
  expect(output).toEqual({ x: -2, y: 4, z: -6 });
  expect(vector).toEqual({ x: 1, y: -2, z: 3 });
});

test("cross products with parallel, zero or identical operands are zero", () => {
  const vector = new Vector3(1, 2, 3);
  const zero = new Vector3();
  const output = new MutableVector3(3, 2, 1);

  expect(vector.dot(zero)).toBe(0);
  expect(vector.crossInto(new Vector3(2, 4, 6), output)).toEqual(zero);
  expect(vector.crossInto(zero, output)).toEqual(zero);
  expect(vector.cross(vector)).toEqual(zero);
  expect(vector).toEqual({ x: 1, y: 2, z: 3 });
});

test("normalization returns an immutable value and supports output reuse", () => {
  const vector = new Vector3(3, 4, 0);
  const output = new MutableVector3(3, 4, 0);

  expect(output.normalizeInto(output)).toBe(output);
  expect(output).toEqual({ x: 0.6, y: 0.8, z: 0 });
  expect(output.length()).toBeCloseTo(1);
  expect(vector).toEqual({ x: 3, y: 4, z: 0 });
  const normalized = vector.normalize();
  expect(normalized).toEqual(output);
  expect(Object.isFrozen(normalized)).toBe(true);
  expect(vector.normalizeInto(output)).toBe(output);
  expect(output).toEqual(normalized);
});

test("normalizing zero clears an existing output", () => {
  const zero = new Vector3();
  const output = new MutableVector3(3, 4, 5);

  expect(zero.length()).toBe(0);
  expect(zero.normalizeInto(output)).toBe(output);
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
