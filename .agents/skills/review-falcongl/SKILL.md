---
name: review-falcongl
description: Review FalconGL pull requests, commits, and local diffs for correctness, API consistency and compatibility, readability, resource ownership, and rendering cost. Use when asked to review a change in FalconGL.
---

# Review FalconGL

## Review workflow

1. Identify the requested scope, base and head or local diff. Read the issue or stated goal and follow [AGENTS.md](../../../AGENTS.md). Review PR commits in order using the [PR guide](../../../docs/development/pull-request.md).
2. Start at the affected caller or public entry point. Compare representative calls before and after an API change. Trace changed implementation paths through their callers and through failure and cleanup where relevant.
3. Apply the relevant checks below. Use the repository guides for current contracts and open design decisions. Run targeted checks when feasible and record which revision and environment they cover.
4. Report findings in Japanese, most consequential first. Keep changes and publication actions within the user's request.

## Review checks

### API use and consistency

- Read typical usage from the caller's perspective. Check setup, operation names, mutation, results and failure handling across related types. Check whether common values such as identity or axis directions are easy to reuse and whether shared constants are protected from writes.
- For example, if `Vector3.normalize()` mutates its receiver while `Quaternion.normalize()` preserves it, show how equivalent calls differ. Evaluate preserving the input for ordinary calls and making a reusable destination explicit for repeated calculations, such as with `normalizeInto(out)`. Check existing callers before recommending a change.

### Published API compatibility

- Compare imports, accepted arguments and types, return values, defaults, side effects, failure behavior and the lifetime of returned values. Verify affected old calls at the type and runtime levels.
- For a breaking change, check the justification, maintainer approval and migration path in the [public API guide](../../../docs/architecture/api-design.md#backward-compatibility).

### Readability and failure handling

- Check whether names and call sites reveal what is tested or changed and what happens on failure. For example, trace what `validateAttribute` checks and whether it throws, returns a result or changes state. Check that numeric limits have a clear meaning and that related steps are easy to follow.
- Compare exceptions, booleans and absent results against the action a caller needs to take. When proposing a contract change, show representative calls for the current and proposed forms and explain the trade-off.
- For unusually complex implementations of common operations, compare established approaches and identify the contract, numerical behavior or performance requirement that justifies extra steps.

### Responsibilities and resource lifetime

- Trace dependencies through the owner of each operation. Check Engine session coordination, Renderer drawing decisions and Graphics Device WebGL operations against the [architecture overview](../../../docs/architecture/overview.md).
- Follow who creates, shares and releases each resource through success, partial failure, repeated disposal and context loss. Check that shared resources remain valid while borrowed and that failures leave subsequent calls in a consistent state. Use the [memory management guide](../../../docs/architecture/memory-management.md) and the current public contract.

### Memory and rendering cost

- Identify whether a cost recurs per object, frame or draw, or occurs at setup. Check temporary allocations, retained CPU and GPU data, redundant WebGL work and additions to core runtime dependencies.
- Check whether frequent paths can reuse outputs and resources while keeping typical caller code simple. Evaluate responsibility boundaries independently of allocation savings.
- For plausible performance changes, look for before and after measurements under equivalent conditions. Distinguish retained memory from allocation churn and label GPU estimates. Use the [performance guide](../../../docs/development/performance.md).

### Correctness and verification

- Check acceptance criteria through normal entry points. For math changes, cover conventions, operation order, degenerate inputs, aliased output and failure behavior where applicable. For rendering changes, check WebGL 2 browser coverage. For lifetime changes, check repeated creation and disposal. Follow the [testing guide](../../../docs/development/testing.md).
- Check that each commit completes one logical change and leaves the project usable. Keep conclusions tied to the change and its affected callers.

## Report findings

- **修正必須** — Show the changed location, trigger, effect and evidence for a defect or contract violation that blocks merge.
- **要確認** — State the missing evidence and what would resolve it.
- **提案** — Explain a concrete improvement and its benefit to callers or maintainers.

Use file and line references. State that no actionable findings were found when applicable. Summarize checks run, results and relevant checks skipped.
