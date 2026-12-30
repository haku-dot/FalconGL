# Memory management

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

## Verification

Measure changes using the [performance guide](../development/performance.md).
