const activeCanvases = new WeakSet<HTMLCanvasElement>();
const MAX_VERTEX_ATTRIB_STRIDE_BYTES = 255;

export interface VertexAttribute {
  readonly location: number;
  readonly size: 1 | 2 | 3 | 4;
  /** Byte stride, or 0 for tightly packed values. */
  readonly stride?: number;
  /** Byte offset within the Float32Array. */
  readonly offset?: number;
}

export interface VertexInput {
  readonly indexCount: number;
  readonly indexType: number;
}

interface OwnedVertexInput {
  readonly vao: WebGLVertexArrayObject;
  readonly vertexBuffer: WebGLBuffer;
  readonly indexBuffer: WebGLBuffer;
  readonly floatAttributeLocations: readonly number[];
}

interface IntegerVertexAttribute {
  readonly name: string;
  readonly location: number;
}

export class GraphicsDevice {
  #canvas: HTMLCanvasElement | undefined;
  #context: WebGL2RenderingContext | undefined;
  #programs:
    Map<WebGLProgram, readonly IntegerVertexAttribute[] | null> | undefined;
  #vertexInputs: Map<VertexInput, OwnedVertexInput> | undefined;

  static create(canvas: HTMLCanvasElement): GraphicsDevice | undefined {
    if (activeCanvases.has(canvas)) {
      throw new Error("The canvas already has an active FalconGL engine.");
    }

    const context = canvas.getContext("webgl2");
    if (!context || context.isContextLost()) {
      return undefined;
    }

    context.clearColor(0, 0, 0, 0);
    context.clear(context.COLOR_BUFFER_BIT);
    if (context.isContextLost()) {
      return undefined;
    }

    return new GraphicsDevice(canvas, context);
  }

  private constructor(
    canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
  ) {
    this.#canvas = canvas;
    this.#context = context;
    activeCanvases.add(canvas);
    canvas.addEventListener("webglcontextlost", this.#handleContextLoss);
  }

  // Each returned program belongs to this session and can be reused until
  // explicitly released or the device is disposed.
  createProgram(vertexSource: string, fragmentSource: string): WebGLProgram {
    const gl = this.#context;
    if (!gl || gl.isContextLost()) {
      throw new Error("The WebGL 2 device is unavailable.");
    }

    let vertex: WebGLShader | undefined;
    let fragment: WebGLShader | undefined;
    let program: WebGLProgram | null = null;
    let linked = false;
    try {
      vertex = compileShader(gl, gl.VERTEX_SHADER, "Vertex", vertexSource);
      fragment = compileShader(
        gl,
        gl.FRAGMENT_SHADER,
        "Fragment",
        fragmentSource,
      );
      program = gl.createProgram();
      if (!program) {
        throw new Error("WebGL 2 could not allocate a program.");
      }
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(
          `WebGL 2 program link failed: ${gl.getProgramInfoLog(program) || "No diagnostic available."}`,
        );
      }
      const integerAttributes = getIntegerVertexAttributes(gl, program);
      if (gl.isContextLost()) {
        throw new Error("The WebGL 2 device is unavailable.");
      }
      // Detach before deleting to release shader storage after a successful link.
      gl.detachShader(program, vertex);
      gl.detachShader(program, fragment);
      (this.#programs ??= new Map()).set(program, integerAttributes);
      linked = true;
      return program;
    } finally {
      if (!gl.isContextLost()) {
        if (!linked && program) {
          gl.deleteProgram(program);
        }
        if (vertex) {
          gl.deleteShader(vertex);
        }
        if (fragment) {
          gl.deleteShader(fragment);
        }
      }
    }
  }

  deleteProgram(program: WebGLProgram): void {
    if (!this.#programs?.delete(program)) {
      return;
    }
    const gl = this.#context;
    if (gl && !gl.isContextLost()) {
      if (gl.getParameter(gl.CURRENT_PROGRAM) === program) {
        gl.useProgram(null);
      }
      gl.deleteProgram(program);
    }
  }

  // The device owns the VAO and both buffers. Borrowers may repeatedly bind
  // the returned input without re-uploading its data. CPU arrays remain with
  // the caller, which must retain or recreate them for future recovery.
  createVertexInput(
    vertices: Float32Array,
    indices: Uint8Array | Uint16Array | Uint32Array,
    attributes: readonly VertexAttribute[],
  ): VertexInput {
    const gl = this.#context;
    if (!gl || gl.isContextLost()) {
      throw new Error("The WebGL 2 device is unavailable.");
    }

    const maxAttributes = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number;
    assertVertexAttributeLayout(attributes, maxAttributes, vertices.byteLength);
    if (attributes.length === 0 || indices.length === 0) {
      throw new Error("Vertex input requires attributes and indices.");
    }
    checkVertexInputError(gl, "before setup");

    // Element-array binding is part of the VAO. Preserve the caller's
    // bindings, including the default VAO, even if setup fails.
    const previousVao = gl.getParameter(
      gl.VERTEX_ARRAY_BINDING,
    ) as WebGLVertexArrayObject | null;
    const previousBuffer = gl.getParameter(
      gl.ARRAY_BUFFER_BINDING,
    ) as WebGLBuffer | null;

    let vao: WebGLVertexArrayObject | null = null;
    let vertexBuffer: WebGLBuffer | null = null;
    let indexBuffer: WebGLBuffer | null = null;
    let registered = false;
    try {
      vao = gl.createVertexArray();
      if (!vao) {
        throw new Error("WebGL 2 could not allocate a vertex array.");
      }
      vertexBuffer = gl.createBuffer();
      if (!vertexBuffer) {
        throw new Error("WebGL 2 could not allocate a vertex buffer.");
      }
      indexBuffer = gl.createBuffer();
      if (!indexBuffer) {
        throw new Error("WebGL 2 could not allocate an index buffer.");
      }

      gl.bindVertexArray(vao);
      configureVertexArray(
        gl,
        vertexBuffer,
        indexBuffer,
        vertices,
        indices,
        attributes,
      );
      if (gl.isContextLost()) {
        throw new Error("The WebGL 2 device is unavailable.");
      }

      const indexType =
        indices.BYTES_PER_ELEMENT === Uint8Array.BYTES_PER_ELEMENT
          ? gl.UNSIGNED_BYTE
          : indices.BYTES_PER_ELEMENT === Uint16Array.BYTES_PER_ELEMENT
            ? gl.UNSIGNED_SHORT
            : gl.UNSIGNED_INT;
      // Keep WebGL handles private to the device. The returned object is an
      // immutable identity and draw metadata, never the ownership record.
      const input: VertexInput = Object.freeze({
        indexCount: indices.length,
        indexType,
      });
      (this.#vertexInputs ??= new Map()).set(input, {
        vao,
        vertexBuffer,
        indexBuffer,
        floatAttributeLocations: attributes.map(({ location }) => location),
      });
      registered = true;
      return input;
    } finally {
      if (!gl.isContextLost()) {
        gl.bindVertexArray(previousVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, previousBuffer);
        if (!registered) {
          if (vao) gl.deleteVertexArray(vao);
          if (indexBuffer) gl.deleteBuffer(indexBuffer);
          if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
        }
      }
    }
  }

  bindVertexInput(input: VertexInput | null): void {
    const gl = this.#context;
    if (!gl || gl.isContextLost()) {
      throw new Error("The WebGL 2 device is unavailable.");
    }
    const owned = input ? this.#vertexInputs?.get(input) : undefined;
    if (input && !owned) {
      throw new Error("The vertex input does not belong to this device.");
    }
    gl.bindVertexArray(owned?.vao ?? null);
  }

  // Submit the entire index buffer as triangles using existing device resources.
  drawIndexedTriangles(program: WebGLProgram, input: VertexInput): void {
    const gl = this.#context;
    if (!gl || gl.isContextLost()) {
      throw new Error("The WebGL 2 device is unavailable.");
    }
    const integerAttributes = this.#programs?.get(program);
    if (integerAttributes === undefined) {
      throw new Error("The program does not belong to this device.");
    }
    const owned = this.#vertexInputs?.get(input);
    if (!owned) {
      throw new Error("The vertex input does not belong to this device.");
    }
    if (integerAttributes) {
      for (const { name, location } of integerAttributes) {
        if (owned.floatAttributeLocations.includes(location)) {
          throw new Error(
            `Integer vertex attribute "${name}" at location ${location} cannot use a Float32 vertex array.`,
          );
        }
      }
    }

    gl.useProgram(program);
    gl.bindVertexArray(owned.vao);
    gl.drawElements(gl.TRIANGLES, input.indexCount, input.indexType, 0);
  }

  deleteVertexInput(input: VertexInput): void {
    const owned = this.#vertexInputs?.get(input);
    if (!owned) {
      return;
    }
    this.#vertexInputs?.delete(input);
    const gl = this.#context;
    if (gl && !gl.isContextLost()) {
      if (gl.getParameter(gl.VERTEX_ARRAY_BINDING) === owned.vao) {
        gl.bindVertexArray(null);
      }
      releaseVertexInput(gl, owned);
    }
  }

  dispose(): void {
    const canvas = this.#canvas;
    if (!canvas) {
      return;
    }

    const gl = this.#context;
    if (gl && !gl.isContextLost() && this.#programs) {
      const current = gl.getParameter(
        gl.CURRENT_PROGRAM,
      ) as WebGLProgram | null;
      if (current && this.#programs.has(current)) {
        gl.useProgram(null);
      }
      for (const program of this.#programs.keys()) {
        gl.deleteProgram(program);
      }
    }
    if (gl && !gl.isContextLost() && this.#vertexInputs) {
      const current = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      for (const input of this.#vertexInputs.values()) {
        if (input.vao === current) gl.bindVertexArray(null);
        releaseVertexInput(gl, input);
      }
    }
    this.#vertexInputs = undefined;
    this.#programs = undefined;
    this.#context = undefined;
    canvas.removeEventListener("webglcontextlost", this.#handleContextLoss);
    activeCanvases.delete(canvas);
    this.#canvas = undefined;
  }

  #handleContextLoss = (): void => {
    this.dispose();
  };
}

function getIntegerVertexAttributes(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
): IntegerVertexAttribute[] | null {
  const count = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES) as number;
  let attributes: IntegerVertexAttribute[] | null = null;
  for (let i = 0; i < count; i++) {
    const attribute = gl.getActiveAttrib(program, i);
    switch (attribute?.type) {
      case gl.INT:
      case gl.INT_VEC2:
      case gl.INT_VEC3:
      case gl.INT_VEC4:
      case gl.UNSIGNED_INT:
      case gl.UNSIGNED_INT_VEC2:
      case gl.UNSIGNED_INT_VEC3:
      case gl.UNSIGNED_INT_VEC4:
        (attributes ??= []).push({
          name: attribute.name,
          location: gl.getAttribLocation(program, attribute.name),
        });
    }
  }
  return attributes;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  stage: string,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error(
      `WebGL 2 could not allocate a ${stage.toLowerCase()} shader.`,
    );
  }

  let compiled = false;
  try {
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(
        `${stage} shader compilation failed: ${gl.getShaderInfoLog(shader) || "No diagnostic available."}`,
      );
    }
    compiled = true;
    return shader;
  } finally {
    if (!compiled && !gl.isContextLost()) {
      gl.deleteShader(shader);
    }
  }
}

function assertVertexAttributeLayout(
  attributes: readonly VertexAttribute[],
  maxAttributes: number,
  vertexBufferByteLength: number,
): void {
  const bytesPerComponent = Float32Array.BYTES_PER_ELEMENT;
  for (let i = 0; i < attributes.length; i++) {
    const attribute = attributes[i]!;
    const {
      location,
      size,
      stride: byteStride = 0,
      offset: byteOffset = 0,
    } = attribute;

    const isLocationInRange =
      Number.isInteger(location) && location >= 0 && location < maxAttributes;
    if (!isLocationInRange) {
      throw new Error(
        `Vertex attribute at index ${i} requires an integer location in [0, ${maxAttributes}).`,
      );
    }
    if (hasDuplicateLocation(attributes, i, location)) {
      throw new Error(
        `Vertex attribute at location ${location} is declared more than once.`,
      );
    }
    const isSupportedComponentCount =
      Number.isInteger(size) && size >= 1 && size <= 4;
    if (!isSupportedComponentCount) {
      throw new Error(
        `Vertex attribute at location ${location} requires an integer component count from 1 to 4.`,
      );
    }
    const isSupportedByteStride =
      byteStride <= MAX_VERTEX_ATTRIB_STRIDE_BYTES &&
      isFloat32AlignedByteCount(byteStride);
    if (!isSupportedByteStride) {
      throw new Error(
        `Vertex attribute at location ${location} requires a byte stride from 0 to ${MAX_VERTEX_ATTRIB_STRIDE_BYTES} aligned to Float32.`,
      );
    }
    if (!isFloat32AlignedByteCount(byteOffset)) {
      throw new Error(
        `Vertex attribute at location ${location} requires a nonnegative byte offset aligned to Float32.`,
      );
    }
    const firstValueEnd = byteOffset + size * bytesPerComponent;
    if (firstValueEnd > vertexBufferByteLength) {
      throw new Error(
        `The first value for vertex attribute at location ${location} exceeds the vertex buffer.`,
      );
    }
  }
}

function isFloat32AlignedByteCount(byteCount: number): boolean {
  return (
    Number.isInteger(byteCount) &&
    byteCount >= 0 &&
    byteCount % Float32Array.BYTES_PER_ELEMENT === 0
  );
}

function hasDuplicateLocation(
  attributes: readonly VertexAttribute[],
  end: number,
  location: number,
): boolean {
  for (let i = 0; i < end; i++) {
    if (attributes[i]?.location === location) return true;
  }
  return false;
}

function configureVertexArray(
  gl: WebGL2RenderingContext,
  vertexBuffer: WebGLBuffer,
  indexBuffer: WebGLBuffer,
  vertices: Float32Array,
  indices: Uint8Array | Uint16Array | Uint32Array,
  attributes: readonly VertexAttribute[],
): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  checkVertexInputError(gl, "vertex upload");

  for (const { location, size, stride = 0, offset = 0 } of attributes) {
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    gl.enableVertexAttribArray(location);
  }
  checkVertexInputError(gl, "attribute setup");

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  checkVertexInputError(gl, "index upload");
}

function checkVertexInputError(
  gl: WebGL2RenderingContext,
  stage: string,
): void {
  const error = gl.getError();
  if (error !== gl.NO_ERROR) {
    throw new Error(
      `WebGL 2 vertex input ${stage} failed (0x${error.toString(16)}).`,
    );
  }
}

function releaseVertexInput(
  gl: WebGL2RenderingContext,
  input: OwnedVertexInput,
): void {
  gl.deleteVertexArray(input.vao);
  gl.deleteBuffer(input.indexBuffer);
  gl.deleteBuffer(input.vertexBuffer);
}
