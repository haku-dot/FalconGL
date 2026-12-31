# Memory management

[Architecture overview](overview.md) · [Rendering one frame](rendering-pipeline.md)

## Allocation and reuse

| Resource | Strategy |
| --- | --- |
| Optional state | Initialize on demand |
| Scratch space | Reuse within the rendering pass. Keep it private to the pass. |
| Large numeric collections | Prefer contiguous storage |
| Caches | Set bounds or provide explicit release |

## GPU resource lifetime

1. Assign an owner and track any shared ownership.
2. Before discarding CPU data, confirm that required queries and recovery still work.
3. Handle context loss and make repeated disposal safe.

### Shader programs

The internal graphics device owns its linked WebGL programs. The renderer can
reuse a program without recompiling either shader. Successful linking detaches
and releases the temporary shaders; unsuccessful compilation or linking releases
any handles allocated by the attempt.

Releasing a program or disposing its device deletes the owned program once.
Context loss invalidates those handles and ends the current session without
issuing stale deletions against a restored context. Shader source is not retained
by the device yet; program recovery is planned for Phase 4.

### Vertex inputs

The internal graphics device allocates one VAO, a vertex buffer and an index
buffer for each vertex input. Attributes currently describe floats, with
locations, component counts and optional byte strides and offsets. The caller
supplies valid vertex/index ranges; index arrays use 8-, 16- or 32-bit unsigned
elements. A successful setup preserves previously bound VAO and array buffer
state. The reusable input can be bound repeatedly without uploading the data
again.

CPU data is borrowed only while uploading; the device does not keep another
copy. The caller or future geometry owner must retain or recreate the source
arrays and layout for recovery. Explicit release, partial setup failure and
session disposal release each owned GPU handle once. Context loss invalidates
these handles and discards ownership; rebuilding resources remains Phase 4
work.

## Shared geometry

Two meshes can draw the same geometry. In this example, solid arrows show management responsibilities and dotted arrows show borrowed references.

```mermaid
flowchart TB
    accTitle: Two meshes borrow one geometry
    accDescr: The scene manages two meshes. Both borrow a geometry whose GPU allocation is managed by the resource manager through the graphics device.
    S[Scene] --> A[Mesh A]
    S --> B[Mesh B]
    A -.-> G[Shared geometry]
    B -.-> G
    M[Resource Manager] --> G
    G -->|backed by| V[GPU vertex buffer]
```

| Event | Expected result |
| --- | --- |
| Dispose mesh A | Release its scene data. Mesh B can still draw. |
| Dispose mesh B | No mesh in this example still borrows the geometry. The owner may retain it for reuse. |
| Owner releases the unused geometry | The resource manager asks the graphics device to delete the GPU buffer once. |

This example leaves the choice of reference counting or explicit tracking open.

## Context recovery

The proposed recovery path checks each resource separately. A handle from the lost context cannot be reused.

```mermaid
flowchart TD
    accTitle: Recovery after WebGL context loss
    accDescr: Pause rendering on loss. Once the context returns, restore each resource or report it as unavailable. Resume only when required resources are ready.
    A[Context lost] --> B[Pause drawing and invalidate GPU handles and cached state]
    B -->|Context restored| C{"Can the resource be rebuilt?"}
    C -->|Source or rebuild recipe available| D[Recreate GPU resource]
    C -->|No recovery source| E[Report unavailable resource]
    D -->|Failure| E
    D -->|Success| F[Mark resource ready]
    F -->|All required resources ready| G[Resume drawing]
```

If a required resource is unavailable, keep affected draws suspended and notify the caller. Before dropping CPU data, decide whether to retain a reload source or accept that the application must supply a replacement.

## Verification

Measure changes using the [performance guide](../development/performance.md).
