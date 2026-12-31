const activeCanvases = new WeakSet<HTMLCanvasElement>();

export class GraphicsDevice {
  #canvas: HTMLCanvasElement | undefined;

  constructor(canvas: HTMLCanvasElement) {
    if (activeCanvases.has(canvas)) {
      throw new Error("The canvas already has an active FalconGL engine.");
    }

    const context = canvas.getContext("webgl2");
    if (!context) {
      throw new Error("WebGL 2 is unavailable on this canvas.");
    }
    if (context.isContextLost()) {
      throw new Error("The WebGL 2 context is lost.");
    }

    context.clearColor(0, 0, 0, 0);
    context.clear(context.COLOR_BUFFER_BIT);
    if (context.isContextLost()) {
      throw new Error("The WebGL 2 context was lost during initialization.");
    }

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
