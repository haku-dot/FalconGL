import { expect, test } from "vitest";

test("the entry point loads without a browser", async () => {
  const module = await import("../../src/index");
  expect(module.createEngine).toBeTypeOf("function");
});
