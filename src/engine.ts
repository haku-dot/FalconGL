import { GraphicsDevice, type GraphicsDeviceFailure } from "./graphics-device";

/** A session bound to a WebGL 2 canvas. */
export interface Engine {
  /** Ends the session. Repeated calls have no effect. */
  dispose(): void;
}

/** A new engine or the reason the canvas could not start a session. */
export type EngineCreationResult =
  { ok: true; engine: Engine } | { ok: false; reason: GraphicsDeviceFailure };

/**
 * Starts a session on a dedicated canvas and clears its drawing buffer.
 * Context loss ends the session. The caller can create a new engine once WebGL 2
 * is available again.
 */
export function createEngine(canvas: HTMLCanvasElement): EngineCreationResult {
  const device = GraphicsDevice.create(canvas);
  if (typeof device === "string") {
    return { ok: false, reason: device };
  }

  return {
    ok: true,
    engine: {
      dispose() {
        device.dispose();
      },
    },
  };
}
