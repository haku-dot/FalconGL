import { GraphicsDevice } from "../graphics/GraphicsDevice";

/** A session bound to a WebGL 2 canvas. */
export interface Engine {
  /** Ends the session. Repeated calls have no effect. */
  dispose(): void;
}

/**
 * Starts a session on a dedicated canvas and clears its drawing buffer.
 * Returns undefined if WebGL 2 is unavailable or the context is lost.
 * Context loss ends the session. The caller can create a new engine once WebGL 2
 * is available again.
 * @throws If the canvas already has an active engine.
 */
export function createEngine(canvas: HTMLCanvasElement): Engine | undefined {
  const device = GraphicsDevice.create(canvas);
  if (!device) {
    return undefined;
  }

  return {
    dispose() {
      device.dispose();
    },
  };
}
