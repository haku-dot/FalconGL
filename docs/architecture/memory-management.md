# Memory management

Initialize optional state on demand. Reuse scratch space within a rendering pass and avoid exposing it as persistent object state. Prefer contiguous numeric storage for large collections. Bound caches or provide explicit release.

Assign each GPU resource an owner. Make disposal safe to repeat. Track shared ownership and handle context loss. Discard CPU data only when required queries and recovery remain possible. Verify changes using the [performance guide](../development/performance.md).
