# Dependencies

## Runtime packages

Keep the core free of runtime dependencies by default. Propose exceptions for review before implementation.

| Review area | Evidence |
| --- | --- |
| Need | Alternatives and their trade-offs |
| License | Compatibility with the project license |
| Maintenance | Ongoing support and upkeep |
| Footprint | Bundle size and runtime memory impact |

## Development tools

Keep development tools separate from runtime packages. Commit lockfile updates with their manifest changes.
