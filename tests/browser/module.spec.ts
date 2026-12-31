import { test as base, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const test = base.extend<{ moduleUrl: string }>({
  moduleUrl: async ({ page }, use) => {
    const source = readFileSync("dist/falcongl.js", "utf8");
    const url = await page.evaluate(
      (code) =>
        URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
      source,
    );
    try {
      await use(url);
    } finally {
      await page.evaluate((url) => URL.revokeObjectURL(url), url);
    }
  },
});

test.use({ channel: process.env.CHROME_CHANNEL || "chrome" });

test("the built ES module loads in a browser", async ({ page, moduleUrl }) => {
  const loaded = await page.evaluate(
    async (url) => typeof (await import(url)).createEngine,
    moduleUrl,
  );
  expect(loaded).toBe("function");
});

test("creating and disposing engines clears pixels and releases the canvas", async ({
  page,
  moduleUrl,
}) => {
  const cycles = await page.evaluate(async (url) => {
    const { createEngine } = (await import(
      url
    )) as typeof import("../../src/index");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4;
    const gl = canvas.getContext("webgl2");
    if (!gl) {
      throw new Error("Chrome did not provide WebGL 2.");
    }

    const readPixel = () => {
      const pixel = new Uint8Array(4);
      gl.readPixels(2, 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return Array.from(pixel);
    };

    const cycles = [];
    for (let i = 0; i < 3; i++) {
      gl.clearColor(1, 0, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const before = readPixel();
      const engine = createEngine(canvas);
      if (!engine) {
        throw new Error("Failed to initialize a working WebGL 2 canvas.");
      }
      const after = readPixel();
      let duplicateError;
      try {
        createEngine(canvas);
      } catch (error) {
        duplicateError = error instanceof Error ? error.message : undefined;
      }

      engine.dispose();
      engine.dispose();
      cycles.push({ before, after, duplicateError, lost: gl.isContextLost() });
    }
    return cycles;
  }, moduleUrl);

  expect(cycles).toEqual(
    Array.from({ length: 3 }, () => ({
      before: [255, 0, 255, 255],
      after: [0, 0, 0, 0],
      duplicateError: "The canvas already has an active FalconGL engine.",
      lost: false,
    })),
  );
});

test("creation fails when the canvas cannot provide WebGL 2", async ({
  page,
  moduleUrl,
}) => {
  await expect(
    page.evaluate(async (url) => {
      const { createEngine } = (await import(
        url
      )) as typeof import("../../src/index");
      const canvas = document.createElement("canvas");
      if (!canvas.getContext("2d")) {
        throw new Error("Chrome did not provide a 2D context.");
      }
      return createEngine(canvas);
    }, moduleUrl),
  ).resolves.toBeUndefined();
});

test("context loss ends the old session and allows a new one after restoration", async ({
  page,
  moduleUrl,
}) => {
  const result = await page.evaluate(async (url) => {
    const { createEngine } = (await import(
      url
    )) as typeof import("../../src/index");
    const canvas = document.createElement("canvas");
    const engine = createEngine(canvas);
    if (!engine) {
      throw new Error("Failed to initialize the canvas before context loss.");
    }
    const gl = canvas.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!gl || !extension) {
      engine.dispose();
      return null;
    }

    const lost = new Promise<void>((resolve) => {
      canvas.addEventListener(
        "webglcontextlost",
        (event) => {
          event.preventDefault();
          resolve();
        },
        { once: true },
      );
    });
    extension.loseContext();
    await lost;

    const returnedUndefinedDuringLoss = createEngine(canvas) === undefined;

    const restored = new Promise<void>((resolve) => {
      canvas.addEventListener("webglcontextrestored", () => resolve(), {
        once: true,
      });
    });
    // Let the browser finish dispatching the loss event before restoring.
    setTimeout(() => extension.restoreContext(), 0);
    await restored;

    const newEngine = createEngine(canvas);
    if (!newEngine) {
      throw new Error("Failed to initialize the restored WebGL 2 canvas.");
    }

    engine.dispose();
    engine.dispose();
    let duplicateError;
    try {
      createEngine(canvas);
    } catch (error) {
      duplicateError = error instanceof Error ? error.message : undefined;
    }
    newEngine.dispose();
    return { returnedUndefinedDuringLoss, duplicateError };
  }, moduleUrl);

  test.skip(
    result === null,
    "WEBGL_lose_context is unavailable in this browser.",
  );
  expect(result).toEqual({
    returnedUndefinedDuringLoss: true,
    duplicateError: "The canvas already has an active FalconGL engine.",
  });
});
