import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { accessSync, constants } from 'node:fs'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const current = git('config', '--get-regexp', '^core[.]hookspath$|^core[.]repositoryformatversion$')
for (const line of current.split('\n')) {
  if (line.startsWith('core.hookspath ') && line !== 'core.hookspath .githooks') {
    throw Error('Existing core.hooksPath detected. Review it before enabling project hooks.')
  }
}
for (const name of ['pre-commit','pre-merge-commit','commit-msg','pre-push']) {
  accessSync(new URL('../.githooks/' + name, import.meta.url), constants.X_OK)
}
git('config', '--local', 'core.hooksPath', '.githooks')
console.log('FalconGL hooks enabled for this clone.')
