# Public API design

[Architecture overview](overview.md) · [Memory management](memory-management.md)

## Backward compatibility

**Preserve published APIs by default.** Users should be able to upgrade FalconGL without rewriting working applications. Every breaking change shifts migration and testing costs to users.

Before exporting a symbol, decide whether callers need it and whether we can maintain its contract. Keep implementation details private.

| Contract | Examples of breaking changes |
| --- | --- |
| Imports and calls | Removing an export, renaming a method or requiring a new argument |
| TypeScript types | Rejecting a previously valid input or changing a return type in a way that breaks callers |
| Documented behavior | Changing a default, mutating an input or shortening the lifetime of a returned buffer |

### When a change is necessary

1. **Prefer a compatible extension.** Add an opt-in option or a new method while preserving existing calls and defaults.
2. **Justify any exception.** Explain the user impact, why compatible alternatives fall short and how existing applications can migrate. Obtain explicit maintainer approval before proceeding with a breaking change.
3. **Provide a transition.** When replacing an API, mark the old entry point with `@deprecated`, identify the replacement and keep the old behavior available during the transition. Announce the removal plan and publish a before-and-after example.
4. **Verify the upgrade.** Test representative calls from the previous release for both TypeScript compatibility and runtime behavior. Cover any intended migration path.

## Choosing a creation API

Choose the creation pattern based on who manages the object's lifetime. The examples below illustrate the design direction. Exact signatures are still under discussion.

```mermaid
flowchart TD
    accTitle: Choosing a public creation pattern
    accDescr: Use public constructors for independent values. Create managed objects through the factory of the appropriate owner.
    Q{"Standalone math value?"}
    Q -->|Yes| V["Public constructor<br/>new Vector3()"]
    Q -->|No| K{"What is being created?"}
    K -->|Engine| A["createEngine(canvas)"]
    K -->|Scene or shared resource| B["Engine factory<br/>engine.createGeometry()"]
    K -->|Scene member| C["Scene factory<br/>scene.createMesh()"]
```

| What callers need | Creation pattern | Examples |
| --- | --- | --- |
| An engine bound to a canvas | Export a factory function | `createEngine(canvas)` |
| A scene managed by an engine | Use an engine factory method | `engine.createScene()` |
| An object registered in a scene | Use a scene factory method | `scene.createMesh(...)`, `scene.createCamera(...)` |
| A resource that can be shared across scenes in an engine | Use an engine factory method | `engine.createGeometry(...)`, `engine.createMaterial(...)`, `engine.createTexture(...)` |
| A standalone math value | Export a class with a public constructor | `new Vector3(1, 2, 3)`, `new Matrix4()`, `new Quaternion()` |

### Managed objects

Expose the factory and a public TypeScript interface for the returned object. Keep concrete classes private so FalconGL can change allocation, registration and storage without requiring callers to change their code. Factories alone do not reduce memory use.

An engine factory method can delegate resource creation to the resource manager. Keep the renderer, graphics device and memory tracker internal. Callers should never need to construct them or inspect their runtime class.

### Engine lifetime

```ts
import { createEngine } from "falcongl";

const engine = createEngine(canvas);
if (engine) {
  // When the canvas session ends:
  engine.dispose();
} else {
  // Show a fallback.
}
```

Pass a dedicated `HTMLCanvasElement`. On success, `createEngine` acquires WebGL 2, clears the color buffer to transparent black and returns an engine. It returns `undefined` if WebGL 2 is unavailable on the canvas or its context is lost.

Each canvas can have one active engine. Calling `createEngine` again on an occupied canvas throws. Dispose of the existing engine before reusing its canvas or pass a different canvas.

Call `dispose()` when the session ends. Repeated calls are safe. Disposal releases FalconGL's canvas registration and event listener. The browser continues to own the WebGL context.

Context loss ends the session automatically. The engine does not request restoration. If the context becomes available again, create a new engine to start a new session. Importing the library itself does not require a DOM.

### Standalone math values

Use public constructors for independent values such as `Vector2`, `Vector3`, `Matrix3`, `Matrix4` and `Quaternion`. These values need no engine, scene registration or GPU cleanup. Once published, their constructors and runtime class identity become part of the compatibility contract.

Math operations that return a value leave their operands unchanged. Use an
`Into` operation with the corresponding mutable output type to reuse storage.

#### Vector3 operations

`Vector3` is an immutable value. Each omitted constructor argument defaults
to zero. Operations accept any `Vector3Like` as a vector operand.

- `add`, `subtract`, `scale`, `cross` and `normalize` return immutable
  vectors and leave their operands unchanged.
- The corresponding `addInto`, `subtractInto`, `scaleInto`, `crossInto` and
  `normalizeInto` operations write into a caller-owned `MutableVector3` and
  return it. The output may also be an operand.
- `dot` and `length` return numbers and leave their operands unchanged.
- For a zero-length vector, `normalize` returns `Vector3.ZERO` and
  `normalizeInto` overwrites the output with `(0, 0, 0)`.

`Vector3.ZERO` and `Vector3.ONE` are shared values for `(0, 0, 0)` and
`(1, 1, 1)`. Pass them as operands to methods such as `vector.add(Vector3.ONE)`.

`Vector3.UNIT_X`, `Vector3.UNIT_Y` and `Vector3.UNIT_Z` provide shared,
read-only values for the positive X, Y and Z unit directions, respectively.

When migrating in-place calculations, assign the returned value
(`v = v.normalize()`) or keep a `MutableVector3` and explicitly write into it
(`v.normalizeInto(v)`). Use `MutableVector3.set(x, y, z)` to replace components
in reusable storage.

#### Matrix4 conventions

| Convention | Matrix4 behavior |
| --- | --- |
| Coordinates | Right-handed. Positive angles follow the right-hand rule and are expressed in radians. |
| Layout | Column-major. The element at row `r`, column `c` has index `4 * c + r`. Translation occupies indices 12–14. |
| Multiplication | Column vectors. `a.multiply(b)` and `a.multiplyInto(b, out)` compute `A × B`, so `B` acts first. The model, view and projection order is `P × V × M × point`. |

`Matrix4` is immutable. With no arguments, the constructor creates an identity
matrix. Supply 16 column-major components for a custom matrix, or use
`Matrix4.fromTranslation`, `fromScale` or `fromRotationX/Y/Z` for common transforms.
`Matrix4.IDENTITY` and `Matrix4.ZERO` are shared values.

`MutableMatrix4` starts at identity and offers `set`, `setIdentity`,
`setTranslation`, `setScale` and `setRotationX/Y/Z` to reuse its storage.
On either matrix type, `writeTo` copies 16 column-major components to a
caller-owned `Float32Array` or `Float64Array`. A `Float32Array` can be passed
to WebGL's `uniformMatrix4fv` with `transpose` set to `false`.

`multiply` and `invert` return immutable matrices. `multiplyInto` and
`invertInto` write to a `MutableMatrix4` and return it on success. The output
may also be an operand. Both inversion methods return `undefined` when the
computed determinant is zero or non-finite, or the inverse has non-finite
elements. `invertInto` preserves the output on failure.
Inversion uses JavaScript floating-point arithmetic, so extreme magnitudes
and ill-conditioned matrices can cause overflow, underflow or loss of precision.

When migrating from an in-place `a.multiply(b)` or `a.invert()`, either
capture the returned value or keep a `MutableMatrix4` and pass it as the
output with `a.multiplyInto(b, a)` or `a.invertInto(a)`.

`transformPoint(point)` multiplies `(x, y, z, 1)`, divides by its homogeneous
`w` and returns an immutable `Vector3`. Use
`transformPointInto(point, out)` with a `MutableVector3` for caller-owned output.
The output vector may also be the input. A zero or non-finite `w` returns
`undefined` and preserves the output.

#### Quaternion rotations

`Quaternion` is an immutable value with read-only components in `(x, y, z, w)`
order, with `w` as the scalar part. `new Quaternion(x, y, z, w)` accepts raw
components. `new Quaternion()` produces the identity rotation `(0, 0, 0, 1)`.
Use `Quaternion.IDENTITY` to share the identity value without allocating a
quaternion on each use.

- `Quaternion.fromAxisAngle(axis, angle)` accepts a `Vector3Like` axis of any
  length. Angles use radians and follow the right-hand rule. A zero axis,
  non-finite axis component or non-finite angle returns `Quaternion.IDENTITY`.
- `normalize()` returns a unit quaternion. All-zero or non-finite components
  return `Quaternion.IDENTITY`.
- `a.multiply(b)` returns the Hamilton product `A × B`, so `B` acts first, as
  with `Matrix4`. The product is not normalized automatically.
- `toMatrix4()` returns the corresponding rotation as an immutable matrix.
  Use `toMatrix4Into(out)` with a `MutableMatrix4` to write into caller-owned
  storage. Both accept finite non-unit values, and `q` and `-q` yield the same
  rotation. All-zero or non-finite components produce the identity matrix.

Normalization and multiplication leave their operands unchanged.

Use `MutableQuaternion` to reuse quaternion storage. Pass it to
`Quaternion.fromAxisAngleInto(axis, angle, out)`, `q.normalizeInto(out)` or
`q.multiplyInto(other, out)`. Each operation returns the supplied output.
The output may also be an operand. Degenerate inputs to axis-angle conversion
or normalization overwrite the output with identity. A mutable quaternion
supports the same calculations and can write its rotation to a matrix.

## Defaults and integration

- Choose predictable names, minimal setup and low-cost defaults.
- Support direct use from JavaScript and TypeScript.
- Keep the internal storage layout private.

## What callers need to know

| Question | Document |
| --- | --- |
| Who releases the resource? | Ownership and disposal responsibility |
| Can this call modify its inputs? | Mutation and side effects |
| How long is the result valid? | Lifetime and reuse |
| What changes for existing users? | Migration steps for breaking changes |

Offer reusable output parameters when allocating a new result would be expensive. See [Memory management](memory-management.md).
