# Local setup

With Git and Node.js installed, run `node scripts/setup-hooks.mjs` after cloning. This sets the local Git configuration to use the tracked hooks in `.githooks`. Check `git config --get core.hooksPath`. The expected value is `.githooks`.

Review any existing custom hooks before switching. Git only runs hooks from the configured directory. A branch without this directory has no project hooks. Re-run setup for each clone.

Run `node scripts/test-hooks.mjs` to exercise the hooks in temporary repositories. Local hooks catch mistakes. GitHub rules remain necessary because local checks can be bypassed and fast-forward merges do not create a commit.
