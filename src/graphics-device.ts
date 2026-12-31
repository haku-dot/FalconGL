const activeCanvases = new WeakSet<HTMLCanvasElement>();

export class GraphicsDevice {
  #canvas: HTMLCanvasElement | undefined;
  #context: WebGL2RenderingContext | undefined;
  #programs: Set<WebGLProgram> | undefined;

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
      if (gl.isContextLost()) {
        throw new Error("The WebGL 2 device is unavailable.");
      }
      // Detach before deleting to release shader storage after a successful link.
      gl.detachShader(program, vertex);
      gl.detachShader(program, fragment);
      (this.#programs ??= new Set()).add(program);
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
      for (const program of this.#programs) {
        gl.deleteProgram(program);
      }
    }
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
