import { GraphicsDevice } from "./graphics-device";

/** A session bound to a WebGL 2 canvas. */
export interface Engine {
  /** Ends the session. Repeated calls have no effect. */
  dispose(): void;
}

/**
 * Starts a session on a dedicated canvas and clears its drawing buffer.
 * Throws if the canvas already has a live engine or WebGL 2 is unavailable or lost.
 * Context loss ends the session. The caller can create a new engine once WebGL 2
 * is available again.
 */
export function createEngine(canvas: HTMLCanvasElement): Engine {
  const device = new GraphicsDevice(canvas);
  return {
    dispose() {
      device.dispose();
    },
  };
}
