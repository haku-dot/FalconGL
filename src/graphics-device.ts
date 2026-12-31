const activeCanvases = new WeakSet<HTMLCanvasElement>();

export class GraphicsDevice {
  #canvas: HTMLCanvasElement | undefined;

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
