import { test as base, expect } from "@playwright/test";
import { build } from "vite";

const test = base.extend<{ deviceUrl: string }>({
  deviceUrl: async ({ page }, use) => {
    const result = await build({
      configFile: false,
      logLevel: "silent",
      build: {
        write: false,
        lib: { entry: "src/graphics-device.ts", formats: ["es"] },
      },
    });
    const output = Array.isArray(result) ? result[0] : result;
    if (!output || !("output" in output)) {
      throw new Error("Unexpected vertex input fixture build output.");
    }
    const chunk = output.output.find((item) => item.type === "chunk");
    if (!chunk || chunk.type !== "chunk") throw new Error("No fixture code.");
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

test("uploads interleaved attributes and indices once and reuses the VAO", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(async (url) => {
    const { GraphicsDevice } = (await import(
      url
    )) as typeof import("../../src/graphics-device");
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    const device = GraphicsDevice.create(canvas);
    if (!gl || !device) throw new Error("WebGL 2 unavailable.");

    // Establish external state and confirm setup preserves it.
    const oldVao = gl.createVertexArray();
    const oldArray = gl.createBuffer();
    const oldIndex = gl.createBuffer();
    gl.bindVertexArray(oldVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, oldArray);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, oldIndex);

    const buffers: WebGLBuffer[] = [];
    const arrays: WebGLVertexArrayObject[] = [];
    const deletedBuffers: WebGLBuffer[] = [];
    const deletedArrays: WebGLVertexArrayObject[] = [];
    let uploads = 0;
    const bufferData = gl.bufferData.bind(gl);
    gl.bufferData = ((...args: unknown[]) => {
      uploads++;
      Reflect.apply(bufferData, gl, args);
    }) as typeof gl.bufferData;
    const createBuffer = gl.createBuffer.bind(gl);
    gl.createBuffer = () => {
      const buffer = createBuffer();
      if (buffer) buffers.push(buffer);
      return buffer;
    };
    const createVao = gl.createVertexArray.bind(gl);
    gl.createVertexArray = () => {
      const vao = createVao();
      if (vao) arrays.push(vao);
      return vao;
    };
    const deleteBuffer = gl.deleteBuffer.bind(gl);
    gl.deleteBuffer = (buffer) => {
      if (buffer) deletedBuffers.push(buffer);
      deleteBuffer(buffer);
    };
    const deleteVao = gl.deleteVertexArray.bind(gl);
    gl.deleteVertexArray = (vao) => {
      if (vao) deletedArrays.push(vao);
      deleteVao(vao);
    };

    const vertices = new Float32Array([1, 2, 3, 0.2, 0.5, 4, 5, 6, 0.7, 0.9]);
    const indices = new Uint16Array([1, 0, 1]);
    const layout = [
      { location: 0, size: 3 as const, stride: 20 },
      { location: 1, size: 2 as const, stride: 20, offset: 12 },
    ];
    const input = device.createVertexInput(vertices, indices, layout);
    const previousBindingsRestored =
      gl.getParameter(gl.VERTEX_ARRAY_BINDING) === oldVao &&
      gl.getParameter(gl.ARRAY_BUFFER_BINDING) === oldArray &&
      gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) === oldIndex;

    const ownedVao = arrays[0];
    const vertexBuffer = buffers[0];
    const indexBuffer = buffers[1];
    const inspect = () => {
      const attributes = [0, 1].map((location) => ({
        enabled: gl.getVertexAttrib(location, gl.VERTEX_ATTRIB_ARRAY_ENABLED),
        size: gl.getVertexAttrib(location, gl.VERTEX_ATTRIB_ARRAY_SIZE),
        type: gl.getVertexAttrib(location, gl.VERTEX_ATTRIB_ARRAY_TYPE),
        stride: gl.getVertexAttrib(location, gl.VERTEX_ATTRIB_ARRAY_STRIDE),
        offset: gl.getVertexAttribOffset(
          location,
          gl.VERTEX_ATTRIB_ARRAY_POINTER,
        ),
        normalized: gl.getVertexAttrib(
          location,
          gl.VERTEX_ATTRIB_ARRAY_NORMALIZED,
        ),
        bufferCorrect:
          gl.getVertexAttrib(
            location,
            gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING,
          ) === vertexBuffer,
      }));
      return {
        attributes,
        vaoCorrect: gl.getParameter(gl.VERTEX_ARRAY_BINDING) === ownedVao,
        indexCorrect:
          gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) === indexBuffer,
      };
    };
    device.bindVertexInput(input);
    const first = inspect();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer ?? null);
    const vertexReadback = new Float32Array(vertices.length);
    gl.getBufferSubData(gl.ARRAY_BUFFER, 0, vertexReadback);
    const indexReadback = new Uint16Array(indices.length);
    gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, indexReadback);
    gl.bindBuffer(gl.ARRAY_BUFFER, oldArray);
    device.bindVertexInput(null);
    device.bindVertexInput(input);
    const second = inspect();
    const inputDetails = {
      indexCount: input.indexCount,
      correctIndexType: input.indexType === gl.UNSIGNED_SHORT,
    };
    const repeatCounts = {
      uploads,
      buffers: buffers.length,
      arrays: arrays.length,
    };

    device.deleteVertexInput(input);
    device.deleteVertexInput(input);
    const released =
      !gl.isVertexArray(ownedVao ?? null) &&
      buffers.every((buffer) => !gl.isBuffer(buffer)) &&
      gl.getParameter(gl.VERTEX_ARRAY_BINDING) === null;
    let releasedCannotBind = false;
    try {
      device.bindVertexInput(input);
    } catch {
      releasedCannotBind = true;
    }

    // The other index formats must carry their matching draw metadata.
    const byteInput = device.createVertexInput(
      vertices,
      new Uint8Array([0]),
      layout,
    );
    const intInput = device.createVertexInput(
      vertices,
      new Uint32Array([1, 0]),
      layout,
    );
    const formatsCorrect =
      byteInput.indexType === gl.UNSIGNED_BYTE &&
      byteInput.indexCount === 1 &&
      intInput.indexType === gl.UNSIGNED_INT &&
      intInput.indexCount === 2;
    const otherCanvas = document.createElement("canvas");
    const otherDevice = GraphicsDevice.create(otherCanvas);
    if (!otherDevice) throw new Error("Second device unavailable.");
    let rejectsForeign = false;
    try {
      otherDevice.bindVertexInput(intInput);
    } catch {
      rejectsForeign = true;
    }
    otherDevice.deleteVertexInput(intInput);
    otherDevice.dispose();
    device.bindVertexInput(intInput);
    device.dispose();
    device.dispose();
    const allReleased =
      arrays.every((vao) => !gl.isVertexArray(vao)) &&
      buffers.every((buffer) => !gl.isBuffer(buffer));
    const deletesOnce =
      deletedArrays.length === arrays.length &&
      deletedBuffers.length === buffers.length &&
      new Set(deletedArrays).size === arrays.length &&
      new Set(deletedBuffers).size === buffers.length;
    const oldAlive =
      gl.isVertexArray(oldVao) &&
      gl.isBuffer(oldArray) &&
      gl.isBuffer(oldIndex);
    const glError = gl.getError();
    gl.deleteVertexArray(oldVao);
    gl.deleteBuffer(oldArray);
    gl.deleteBuffer(oldIndex);
    return {
      first,
      second,
      previousBindingsRestored,
      inputDetails,
      repeatCounts,
      vertexMatches: vertices.every((value, i) => vertexReadback[i] === value),
      indexMatches: indices.every((value, i) => indexReadback[i] === value),
      released,
      releasedCannotBind,
      formatsCorrect,
      rejectsForeign,
      allReleased,
      deletesOnce,
      oldAlive,
      glError,
    };
  }, deviceUrl);
  const inspect = {
    attributes: [
      {
        enabled: true,
        size: 3,
        type: 5126,
        stride: 20,
        offset: 0,
        normalized: false,
        bufferCorrect: true,
      },
      {
        enabled: true,
        size: 2,
        type: 5126,
        stride: 20,
        offset: 12,
        normalized: false,
        bufferCorrect: true,
      },
    ],
    vaoCorrect: true,
    indexCorrect: true,
  };
  expect(result).toEqual({
    first: inspect,
    second: inspect,
    previousBindingsRestored: true,
    inputDetails: { indexCount: 3, correctIndexType: true },
    repeatCounts: { uploads: 2, buffers: 2, arrays: 1 },
    vertexMatches: true,
    indexMatches: true,
    released: true,
    releasedCannotBind: true,
    formatsCorrect: true,
    rejectsForeign: true,
    allReleased: true,
    deletesOnce: true,
    oldAlive: true,
    glError: 0,
  });
});

test("invalid layouts and partial allocations or uploads release all owned resources", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(async (url) => {
    const { GraphicsDevice } = (await import(
      url
    )) as typeof import("../../src/graphics-device");
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    const device = GraphicsDevice.create(canvas);
    if (!gl || !device) throw new Error("WebGL 2 unavailable.");
    const oldVao = gl.createVertexArray();
    const oldArray = gl.createBuffer();
    const oldIndex = gl.createBuffer();
    gl.bindVertexArray(oldVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, oldArray);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, oldIndex);
    const vertices = new Float32Array([0, 1, 2, 3, 4, 5]);
    const indices = new Uint16Array([0, 1]);
    const validLayout = [{ location: 0, size: 3 as const }];
    let failAt = "";
    let createdBuffers: WebGLBuffer[] = [];
    let createdArrays: WebGLVertexArrayObject[] = [];
    let deletedBuffers: WebGLBuffer[] = [];
    let deletedArrays: WebGLVertexArrayObject[] = [];
    const createBuffer = gl.createBuffer.bind(gl);
    const createVao = gl.createVertexArray.bind(gl);
    gl.createBuffer = () => {
      if (
        failAt === "vertex" ||
        (failAt === "index" && createdBuffers.length === 1)
      )
        return null;
      const buffer = createBuffer();
      if (buffer) createdBuffers.push(buffer);
      return buffer;
    };
    gl.createVertexArray = () => {
      if (failAt === "vao") return null;
      const vao = createVao();
      if (vao) createdArrays.push(vao);
      return vao;
    };
    const deleteBuffer = gl.deleteBuffer.bind(gl);
    const deleteVao = gl.deleteVertexArray.bind(gl);
    gl.deleteBuffer = (buffer) => {
      if (buffer) deletedBuffers.push(buffer);
      deleteBuffer(buffer);
    };
    gl.deleteVertexArray = (vao) => {
      if (vao) deletedArrays.push(vao);
      deleteVao(vao);
    };
    const bufferData = gl.bufferData.bind(gl);
    gl.bufferData = ((...args: unknown[]) => {
      if (
        (failAt === "vertex upload" && args[0] === gl.ARRAY_BUFFER) ||
        (failAt === "index upload" && args[0] === gl.ELEMENT_ARRAY_BUFFER)
      ) {
        // A real WebGL error, not an exception from the mocked API.
        args[2] = 0;
      }
      Reflect.apply(bufferData, gl, args);
    }) as typeof gl.bufferData;
    const vertexAttribPointer = gl.vertexAttribPointer.bind(gl);
    gl.vertexAttribPointer = (...args) => {
      if (failAt === "attribute")
        throw new Error("simulated attribute failure");
      vertexAttribPointer(...args);
    };

    const attempt = (
      stage: string,
      layout: typeof validLayout = validLayout,
    ) => {
      createdBuffers = [];
      createdArrays = [];
      deletedBuffers = [];
      deletedArrays = [];
      failAt = stage;
      let error = "";
      try {
        device.createVertexInput(vertices, indices, layout);
      } catch (caught) {
        error = String(caught);
      }
      return {
        error,
        buffers: createdBuffers.length,
        arrays: createdArrays.length,
        deletedBuffers: deletedBuffers.length,
        deletedArrays: deletedArrays.length,
        noLiveBuffers: createdBuffers.every((buffer) => !gl.isBuffer(buffer)),
        noLiveArrays: createdArrays.every((vao) => !gl.isVertexArray(vao)),
        restored:
          gl.getParameter(gl.VERTEX_ARRAY_BINDING) === oldVao &&
          gl.getParameter(gl.ARRAY_BUFFER_BINDING) === oldArray &&
          gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) === oldIndex,
        glError: gl.getError(),
      };
    };
    const invalid = attempt("", [{ location: -1, size: 3 }]);
    const duplicate = attempt("", [validLayout[0]!, validLayout[0]!]);
    const vao = attempt("vao");
    const vertex = attempt("vertex");
    const index = attempt("index");
    const vertexUpload = attempt("vertex upload");
    const attribute = attempt("attribute");
    const indexUpload = attempt("index upload");
    failAt = "";
    const recovered = device.createVertexInput(vertices, indices, validLayout);
    device.bindVertexInput(recovered);
    device.dispose();
    return {
      invalid,
      duplicate,
      vao,
      vertex,
      index,
      vertexUpload,
      attribute,
      indexUpload,
      recovered: recovered.indexCount === 2,
      glError: gl.getError(),
    };
  }, deviceUrl);
  const failed = (prefix: string, buffers: number, arrays: number) => ({
    error: expect.stringContaining(prefix),
    buffers,
    arrays,
    deletedBuffers: buffers,
    deletedArrays: arrays,
    noLiveBuffers: true,
    noLiveArrays: true,
    restored: true,
    glError: 0,
  });
  expect(result).toEqual({
    invalid: failed("Invalid vertex attribute layout", 0, 0),
    duplicate: failed("Invalid vertex attribute layout", 0, 0),
    vao: failed("allocate a vertex array", 0, 0),
    vertex: failed("allocate a vertex buffer", 0, 1),
    index: failed("allocate an index buffer", 1, 1),
    vertexUpload: failed("vertex upload failed", 2, 1),
    attribute: failed("simulated attribute failure", 2, 1),
    indexUpload: failed("index upload failed", 2, 1),
    recovered: true,
    glError: 0,
  });
});

test("context loss discards vertex input ownership without touching restored resources", async ({
  page,
  deviceUrl,
}) => {
  const result = await page.evaluate(async (url) => {
    const { GraphicsDevice } = (await import(
      url
    )) as typeof import("../../src/graphics-device");
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    const device = GraphicsDevice.create(canvas);
    if (!gl || !device) throw new Error("WebGL 2 unavailable.");
    const extension = gl.getExtension("WEBGL_lose_context");
    if (!extension) {
      device.dispose();
      return null;
    }
    const vertices = new Float32Array([0, 1, 2]);
    const indices = new Uint8Array([0]);
    const layout = [{ location: 0, size: 3 as const }];
    const oldInput = device.createVertexInput(vertices, indices, layout);
    let bufferDeletes = 0;
    let arrayDeletes = 0;
    const deleteBuffer = gl.deleteBuffer.bind(gl);
    const deleteVao = gl.deleteVertexArray.bind(gl);
    gl.deleteBuffer = (buffer) => {
      bufferDeletes++;
      deleteBuffer(buffer);
    };
    gl.deleteVertexArray = (vao) => {
      arrayDeletes++;
      deleteVao(vao);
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
    device.deleteVertexInput(oldInput);
    let oldCannotBind = false;
    try {
      device.bindVertexInput(oldInput);
    } catch {
      oldCannotBind = true;
    }
    const restored = new Promise<void>((resolve) =>
      canvas.addEventListener("webglcontextrestored", () => resolve(), {
        once: true,
      }),
    );
    setTimeout(() => extension.restoreContext(), 0);
    await restored;
    const replacement = GraphicsDevice.create(canvas);
    if (!replacement) throw new Error("Replacement device unavailable.");
    const newInput = replacement.createVertexInput(vertices, indices, layout);
    replacement.bindVertexInput(newInput);
    const liveVao = gl.getParameter(
      gl.VERTEX_ARRAY_BINDING,
    ) as WebGLVertexArrayObject;
    device.deleteVertexInput(oldInput);
    device.dispose();
    const liveAfterStaleRelease = gl.isVertexArray(liveVao);
    replacement.dispose();
    return {
      oldCannotBind,
      liveAfterStaleRelease,
      replacementReleased: !gl.isVertexArray(liveVao),
      bufferDeletes,
      arrayDeletes,
    };
  }, deviceUrl);
  test.skip(result === null, "WEBGL_lose_context unavailable.");
  expect(result).toEqual({
    oldCannotBind: true,
    liveAfterStaleRelease: true,
    replacementReleased: true,
    bufferDeletes: 2,
    arrayDeletes: 1,
  });
});
