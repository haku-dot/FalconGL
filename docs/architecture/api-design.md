# Public API design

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
