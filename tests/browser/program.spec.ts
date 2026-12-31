import { test as base, expect } from "@playwright/test";
import { build } from "vite";

// Build an internal entry only for the browser fixture; the public entry
// continues to expose neither device nor program handles.
const test = base.extend<{ deviceUrl: string }>({
  deviceUrl: async ({ page }, use) => {
    const result = await build({
      configFile: false,
      logLevel: "silent",
      build: {
        write: false,
        lib: { entry: "src/graphics/GraphicsDevice.ts", formats: ["es"] },
      },
    });
    const output = Array.isArray(result) ? result[0] : result;
    if (!output || !("output" in output)) {
      throw new Error("Unexpected fixture build output.");
    }
    const chunk = output.output.find((item) => item.type === "chunk");
    if (!chunk || chunk.type !== "chunk") {
      throw new Error("The fixture build produced no JavaScript.");
    }
    const url = await page.evaluate(
      (code) =>
        URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
      chunk.code,
    );
    try {
      await use(url);
    } finally {
      await page.evaluate((url) => URL.revokeObjectURL(url), url);
    }
  },
});

test.use({ channel: process.env.CHROME_CHANNEL || "chrome" });

const vertex =
  "#version 300 es\nin vec4 position; out vec4 color; void main() { gl_Position = position; color = vec4(1.0); }";
const fragment =
  "#version 300 es\nprecision mediump float; in vec4 color; out vec4 outColor; void main() { outColor = color; }";

test("reuses linked programs and releases owned handles once", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(
    async ({ url, vertex, fragment }) => {
      const { GraphicsDevice } = (await import(
        url
      )) as typeof import("../../src/graphics/GraphicsDevice");
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      const device = GraphicsDevice.create(canvas);
      if (!gl || !device) throw new Error("WebGL 2 unavailable.");
      const deleted: WebGLProgram[] = [];
      const originalDelete = gl.deleteProgram.bind(gl);
      gl.deleteProgram = (program) => {
        if (program) deleted.push(program);
        originalDelete(program);
      };
      const first = device.createProgram(vertex, fragment);
      const second = device.createProgram(vertex, fragment);
      const linked = gl.getProgramParameter(first, gl.LINK_STATUS);
      const detached = gl.getAttachedShaders(first)?.length;
      gl.useProgram(first);
      gl.useProgram(second);
      gl.useProgram(first);
      device.deleteProgram(first);
      device.deleteProgram(first);
      const released = !gl.isProgram(first);
      const currentCleared = gl.getParameter(gl.CURRENT_PROGRAM) === null;
      const secondAlive = gl.isProgram(second);
      gl.useProgram(second);
      device.dispose();
      device.dispose();
      device.deleteProgram(second);
      return {
        linked,
        detached,
        released,
        currentCleared,
        secondAlive,
        secondReleased: !gl.isProgram(second),
        deleteCount: deleted.length,
        firstOnce: deleted.filter((item) => item === first).length,
        secondOnce: deleted.filter((item) => item === second).length,
        glError: gl.getError(),
      };
    },
    { url: deviceUrl, vertex, fragment },
  );
  expect(result).toEqual({
    linked: true,
    detached: 0,
    released: true,
    currentCleared: true,
    secondAlive: true,
    secondReleased: true,
    deleteCount: 2,
    firstOnce: 1,
    secondOnce: 1,
    glError: 0,
  });
});

test("compilation, linking and allocation errors release partial handles", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(
    async ({ url, vertex, fragment }) => {
      const { GraphicsDevice } = (await import(
        url
      )) as typeof import("../../src/graphics/GraphicsDevice");
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      const device = GraphicsDevice.create(canvas);
      if (!gl || !device) throw new Error("WebGL 2 unavailable.");
      const shaders: WebGLShader[] = [];
      const programs: WebGLProgram[] = [];
      let deletedShaders = 0;
      let deletedPrograms = 0;
      let shaderAllocationFails = false;
      let programAllocationFails = false;
      const originalCreateShader = gl.createShader.bind(gl);
      gl.createShader = (type) => {
        if (shaderAllocationFails && type === gl.FRAGMENT_SHADER) return null;
        const shader = originalCreateShader(type);
        if (shader) shaders.push(shader);
        return shader;
      };
      const originalCreateProgram = gl.createProgram.bind(gl);
      gl.createProgram = () => {
        if (programAllocationFails) return null;
        const program = originalCreateProgram();
        if (program) programs.push(program);
        return program;
      };
      const originalDeleteShader = gl.deleteShader.bind(gl);
      gl.deleteShader = (shader) => {
        deletedShaders++;
        originalDeleteShader(shader);
      };
      const originalDeleteProgram = gl.deleteProgram.bind(gl);
      gl.deleteProgram = (program) => {
        deletedPrograms++;
        originalDeleteProgram(program);
      };
      const attempt = (v: string, f: string) => {
        const startS = shaders.length;
        const startP = programs.length;
        const startDS = deletedShaders;
        const startDP = deletedPrograms;
        let message = "";
        try {
          device.createProgram(v, f);
        } catch (error) {
          message = error instanceof Error ? error.message : String(error);
        }
        return {
          message,
          shaders: shaders.length - startS,
          programs: programs.length - startP,
          deletedShaders: deletedShaders - startDS,
          deletedPrograms: deletedPrograms - startDP,
          noLiveShaders: shaders.every((shader) => !gl.isShader(shader)),
          noLivePrograms: programs.every((program) => !gl.isProgram(program)),
        };
      };
      const badVertex = attempt("not a shader", fragment);
      const badFragment = attempt(vertex, "not a shader");
      const linkFailure = attempt(
        vertex,
        fragment
          .replace("in vec4 color;", "in vec3 color;")
          .replace("outColor = color;", "outColor = vec4(color, 1.0);"),
      );
      shaderAllocationFails = true;
      const shaderAllocation = attempt(vertex, fragment);
      shaderAllocationFails = false;
      programAllocationFails = true;
      const programAllocation = attempt(vertex, fragment);
      programAllocationFails = false;
      const recovered = device.createProgram(vertex, fragment);
      const recoveredLinked = gl.getProgramParameter(recovered, gl.LINK_STATUS);
      device.dispose();
      return {
        badVertex,
        badFragment,
        linkFailure,
        shaderAllocation,
        programAllocation,
        recoveredLinked,
        glError: gl.getError(),
      };
    },
    { url: deviceUrl, vertex, fragment },
  );
  const expected = (shaders: number, programs: number, prefix: string) => ({
    message: expect.stringContaining(prefix),
    shaders,
    programs,
    deletedShaders: shaders,
    deletedPrograms: programs,
    noLiveShaders: true,
    noLivePrograms: true,
  });
  expect(result).toEqual({
    badVertex: expected(1, 0, "Vertex shader compilation failed:"),
    badFragment: expected(2, 0, "Fragment shader compilation failed:"),
    linkFailure: expected(2, 1, "WebGL 2 program link failed:"),
    shaderAllocation: expected(1, 0, "could not allocate a fragment shader"),
    programAllocation: expected(2, 0, "could not allocate a program"),
    recoveredLinked: true,
    glError: 0,
  });
});

test("context loss discards old program ownership without deleting restored handles", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(
    async ({ url, vertex, fragment }) => {
      const { GraphicsDevice } = (await import(
        url
      )) as typeof import("../../src/graphics/GraphicsDevice");
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      const device = GraphicsDevice.create(canvas);
      if (!gl || !device) throw new Error("WebGL 2 unavailable.");
      const extension = gl.getExtension("WEBGL_lose_context");
      if (!extension) {
        device.dispose();
        return null;
      }
      const oldProgram = device.createProgram(vertex, fragment);
      let deletions = 0;
      const originalDelete = gl.deleteProgram.bind(gl);
      gl.deleteProgram = (program) => {
        deletions++;
        originalDelete(program);
      };
      const lost = new Promise<void>((resolve) =>
        canvas.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            resolve();
          },
          { once: true },
        ),
      );
      extension.loseContext();
      await lost;
      let creationFailed = false;
      try {
        device.createProgram(vertex, fragment);
      } catch {
        creationFailed = true;
      }
      device.deleteProgram(oldProgram);
      device.dispose();
      const restored = new Promise<void>((resolve) =>
        canvas.addEventListener("webglcontextrestored", () => resolve(), {
          once: true,
        }),
      );
      setTimeout(() => extension.restoreContext(), 0);
      await restored;
      const replacement = GraphicsDevice.create(canvas);
      if (!replacement) throw new Error("Restored device unavailable.");
      const newProgram = replacement.createProgram(vertex, fragment);
      device.deleteProgram(oldProgram);
      device.dispose();
      const replacementAlive = gl.isProgram(newProgram);
      replacement.dispose();
      return {
        creationFailed,
        replacementAlive,
        replacementReleased: !gl.isProgram(newProgram),
        deletions,
      };
    },
    { url: deviceUrl, vertex, fragment },
  );
  test.skip(
    result === null,
    "WEBGL_lose_context is unavailable in this browser.",
  );
  expect(result).toEqual({
    creationFailed: true,
    replacementAlive: true,
    replacementReleased: true,
    deletions: 1,
  });
});
