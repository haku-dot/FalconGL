# Public API design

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
