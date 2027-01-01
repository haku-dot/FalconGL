# Testing

## Pick coverage for the change

| Change | Verification |
| --- | --- |
| Math | CPU tests for expected results and edge cases |
| Rendering | Browser tests with WebGL 2 |
| Resource disposal | Repeated creation and destruction cycles |
| Long-running workloads | Track retained memory over time |
| Bug fixes | Add regression coverage |

## Before review

- Run available type, lint and formatting checks.
- Run relevant tests and build the library when available.
- Report the browser, device and any skipped checks.

See [Development tools](tooling.md) for the checks run by GitHub Actions.

See [Performance evaluation](performance.md) for measurement procedures.
