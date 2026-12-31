# FalconGL architecture

**Design proposal.** These diagrams describe responsibilities. The first release may use a different internal layout or method names.

## Who does what?

The engine coordinates the lifetime of a session. The renderer decides what to draw. The graphics device issues WebGL commands. Keeping these responsibilities separate lets us change a drawing algorithm without changing how applications start and stop the engine.

```mermaid
flowchart TB
    accTitle: FalconGL module responsibilities
    accDescr: The engine coordinates scene, rendering and resource lifetimes. Rendering and resource management both use the graphics device.
    App[Application] -->|public API| E[Engine]
    E -->|manages| S[Scene]
    E -->|delegates drawing| R[Renderer]
    E -->|delegates allocation| M[Resource Manager]
    R -->|reads| S
    R -->|draws| D[Graphics Device]
    M -->|allocates and releases| D
    D --> GL[WebGL 2]
```

Arrows show who calls or uses whom. For example, both the renderer and resource manager use the device. Neither needs to maintain its own WebGL state cache.

| Design question | Responsible component |
| --- | --- |
| When should subsystems start and stop? | Engine |
| Which objects exist and how are they positioned? | Scene, including hierarchy and transforms |
| Which objects are visible and in what order? | Renderer |
| Can two meshes share a buffer, and when can it be released? | Resource Manager |
| Which WebGL calls update state or delete a buffer? | Graphics Device |
| How much storage has been allocated? | Memory Tracker, using reports from the owners |

Math routines serve scene updates and rendering. The memory tracker observes allocations. Neither needs to call the engine.

## Follow a change through the system

| If you are working on… | Start here |
| --- | --- |
| A new public type | [Choose a creation API](api-design.md#choosing-a-creation-api) |
| A draw call or frame allocation | [Follow one frame](rendering-pipeline.md) |
| Sharing and releasing GPU data | [Shared geometry](memory-management.md#shared-geometry) |
| A lost WebGL context | [Context recovery](memory-management.md#context-recovery) |

## Decisions still open

The diagrams leave storage layout, block size, matrix caching and shared-resource accounting open. Compare their memory and frame-time costs using the [performance guide](../development/performance.md) before choosing an implementation.
