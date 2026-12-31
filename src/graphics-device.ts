const activeCanvases = new WeakSet<HTMLCanvasElement>();

export type GraphicsDeviceFailure =
  "canvas-in-use" | "webgl2-unavailable" | "context-lost";

export class GraphicsDevice {
  #canvas: HTMLCanvasElement | undefined;

  static create(
    canvas: HTMLCanvasElement,
  ): GraphicsDevice | GraphicsDeviceFailure {
    if (activeCanvases.has(canvas)) {
      return "canvas-in-use";
    }

    const context = canvas.getContext("webgl2");
    if (!context) {
      return "webgl2-unavailable";
    }
    if (context.isContextLost()) {
      return "context-lost";
    }

    context.clearColor(0, 0, 0, 0);
    context.clear(context.COLOR_BUFFER_BIT);
    if (context.isContextLost()) {
      return "context-lost";
    }

    return new GraphicsDevice(canvas);
  }

  private constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    activeCanvases.add(canvas);
    canvas.addEventListener("webglcontextlost", this.#handleContextLoss);
  }

  dispose(): void {
    const canvas = this.#canvas;
    if (!canvas) {
      return;
    }

    canvas.removeEventListener("webglcontextlost", this.#handleContextLoss);
    activeCanvases.delete(canvas);
    this.#canvas = undefined;
  }

  #handleContextLoss = (): void => {
    this.dispose();
  };
}
