import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, cpSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const cwd = mkdtempSync(join(tmpdir(), 'falcongl-hooks-'))
function check(expected, ...args) {
  const result = spawnSync('git', ['-c','user.name=Test','-c','user.email=test@example.org',
    '-c','commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' })
  if (expected) {
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, expected)
  } else assert.equal(result.status, 0, result.stderr)
}
const git = (...args) => check(null, ...args)
try {
  git('init', '-b', 'main')
  git('init', '--bare', '-b', 'main', 'remote.git')
  git('commit', '--allow-empty', '-m', 'initial')
  git('push', 'remote.git', 'main')
  cpSync(new URL('../.githooks/', import.meta.url), join(cwd,'.githooks'), { recursive: true })
  git('config','core.hooksPath','.githooks')
  check(/Direct commits/, 'commit','--allow-empty','-m','fix: blocked')
  git('switch','-c','topic')
  check(/Conventional Commit/, 'commit','--allow-empty','-m','invalid')
  git('commit','--allow-empty','-m','feat(core): valid')
  git('push','remote.git','topic')
  check(/Direct updates/, 'push','remote.git','topic:main')
  check(/Direct updates/, 'push','remote.git','+topic:main')
  check(/Direct updates/, 'push','remote.git',':main')
  check(/Direct updates/, 'push','remote.git','topic:second','topic:main')
  console.log('Hook checks passed')
} finally {
  rmSync(cwd, {recursive:true,force:true})
}
