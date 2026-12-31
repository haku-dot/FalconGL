import { expect, test } from "vitest";

test("the entry point loads without a browser", async () => {
  await expect(import("../../src/index")).resolves.toBeDefined();
});
