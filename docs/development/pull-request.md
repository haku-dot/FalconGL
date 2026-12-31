# Pull requests

## Review checklist

- Link related issues and explain the purpose and scope.
- Review [each commit](commit-convention.md#plan-atomic-commits) in order. Can any part be accepted or reverted separately? Does each step leave the build and tests working?
- For public API changes, follow the [backward compatibility policy](../architecture/api-design.md#backward-compatibility). Show the effect on existing callers and link any migration guidance.
- Report [verification results](testing.md) and skipped checks.

## Performance evidence

| Situation | Include in the PR |
| --- | --- |
| Performance may change | [Before and after measurements](performance.md) |
| Evidence unavailable | Explain what is missing and why |
| Documentation only | Mark performance as N/A |

## Merge

Address review feedback and follow the [Git workflow](git-workflow.md).
