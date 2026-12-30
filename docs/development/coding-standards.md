# Coding standards

## Naming

| Element | Convention | Example |
| --- | --- | --- |
| Class | PascalCase | `WebGLRenderer` |
| Interface | PascalCase | `RendererOptions` |
| Type alias | PascalCase | `VectorLike` |
| Function | camelCase | `createBuffer` |
| Variable | camelCase | `vertexCount` |
| Shared constant | UPPER_SNAKE_CASE | `MAX_TEXTURE_SIZE` |
| Class file | Class name + `.ts` | `Matrix4.ts` |
| Test file | Subject + `.test.ts` | `Matrix4.test.ts` |

## TypeScript

- Enable strict mode and declare public types explicitly.
- Prefer `unknown` with type narrowing over `any`.
- Avoid mutable global state.

## Documentation in code

Use TSDoc for public APIs. Explain non-obvious trade-offs in English.

See [Public API design](../architecture/api-design.md) for ownership and lifetime requirements.
