# Rendering one frame

[Architecture overview](overview.md) · [Memory management](memory-management.md)

## From a request to a draw call

This proposed path draws opaque objects in one pass. The application decides when to request a frame. A continuous loop or an on-demand scheduler can use the same entry point.

```mermaid
sequenceDiagram
    accTitle: One manually requested frame
    accDescr: The engine delegates a frame to the renderer. The renderer reads updated scene data and submits visible objects to the graphics device.
    participant A as Application
    participant E as Engine
    participant R as Renderer
    participant S as Scene
    participant D as Graphics Device
    A->>E: Request one frame
    E->>R: Render scene with camera
    R->>S: Update changed transforms
    S-->>R: Scene and camera data
    R->>R: Cull invisible objects
    loop Each visible object
        R->>R: Prepare matrices and draw state
        R->>D: Apply state and draw
        D->>D: Issue WebGL commands
    end
    R-->>E: Commands submitted
    E-->>A: Return
```

Returning from the render call means the CPU has submitted commands. The GPU may still be executing them.

The internal graphics device can submit one indexed triangle draw from a program
and vertex input it owns. The caller configures frame state before submission.
The draw binds the program and vertex array, submits the entire index buffer, and
leaves those bindings in place. Subsequent draws reuse the same GPU resources.
If an enabled `Float32` vertex array occupies a location where the shader expects
an integer attribute, the device throws before changing the bindings or submitting
the draw. Integer attributes at locations with disabled arrays can use generic
integer values configured by the caller.

## What survives the frame?

| Lifetime | Data | Reason |
| --- | --- | --- |
| Scene | Transforms and hierarchy | Update changed objects across frames. |
| Render pass | Temporary matrices | Reuse storage for each draw. Keep scratch references private. |
| WebGL context | Device state cache | Skip redundant state changes. Invalidate on context loss. |

A scene with no visible objects skips the draw loop. If transparency requires sorting later, the renderer can collect those draws in a reusable queue. The single-pass path does not require a queue for every object.

## Local transform caching

The internal `LocalTransform` stores mutable position, rotation and scale
components. Reading its local matrix compares the ten components with the last
computed values, so direct edits invalidate the cache. Unchanged reads reuse
the same matrix without converting the quaternion again. Comparison uses
`Object.is`, including for NaN and signed zero.

The matrix applies scale, then rotation, then translation in column-vector
order. The returned matrix is borrowed and reflects subsequent recomputations.
Copy its elements with `writeTo` when a stable snapshot is needed. Scene
ownership and world-transform propagation remain separate work.
