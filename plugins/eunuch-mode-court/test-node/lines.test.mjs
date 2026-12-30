// Pure tests for the activity → pose → line mapping and the no-repeat rotation.
// Run with: node --test plugins/eunuch-mode-court/test-node/
// (Node 22.18+ strips the TypeScript types itself.)
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  POOLS,
  capacityOf,
  POSE_OF,
  STAGE,
  classifyCommand,
  classifyTool,
  detailOf,
  generatedLines,
  isCourtSkill,
  pickLine,
  promptIntent,
} from '../hooks/lines.ts'
import { PALETTE, SPRITES, frameOf, toRows } from '../hooks/sprites.ts'

describe('classifyCommand', () => {
  const cases = [
    ['git push --force origin main', 'treason'],
    ['git push -f', 'treason'],
    ['git push origin +main', 'treason'],
    ['git push --force-with-lease origin feat', 'lease'],
    ['git push origin main', 'push'],
    ['git commit -m "fix"', 'commit'],
    ['git status --short', 'git'],
    ['git log --oneline -5', 'git'],
    ['rm -rf build', 'peril'],
    ['rm -fr node_modules', 'peril'],
    ['git reset --hard HEAD~1', 'peril'],
    ['git clean -fd', 'peril'],
    ['cargo build --release', 'rust'],
    ['cargo test', 'tests'],
    ['npm test', 'tests'],
    ['pnpm run test -- --watch=false', 'tests'],
    ['pytest -q tests/', 'tests'],
    ['go test ./...', 'tests'],
    ['node --test test-node/', 'tests'],
    ['npm install', 'install'],
    ['pip install requests', 'install'],
    ['eslint .', 'lint'],
    ['tsc -p .', 'build'],
    ['npm run build', 'build'],
    ['docker compose up -d', 'infra'],
    ['terraform plan', 'infra'],
    ['psql -c "select 1"', 'db'],
    ['curl -s https://example.com', 'courier'],
    ["sed -i 's/a/b/' treasury.py", 'edit'],
    ["sed -E -i 's/a/b/' x", 'edit'],
    ["perl -pi -e 's/a/b/' x", 'edit'],
    ['git apply fix.patch', 'edit'],
    ["sed -n '1,5p' x", 'bash'],
    ['ls -la', 'bash'],
    ['echo hello', 'bash'],
    // Alarms only for the real thing: not quoted, commented, dry-run or mentioned text.
    ['git push origin main --force', 'treason'],
    ['FOO=1 git push -f origin x', 'treason'],
    ['cd build && rm -rf dist', 'peril'],
    ['sudo rm -rf /tmp/x', 'peril'],
    ['rm -r -f build', 'peril'],
    ['echo "git push --force"', 'bash'],
    ["echo 'rm -rf /'", 'bash'],
    ['rg "rm -rf" README.md', 'bash'],
    ['ls # rm -rf /', 'bash'],
    ['git clean -fdn', 'git'],
    ['git clean -n -f', 'git'],
    ['git clean --dry-run -fd', 'git'],
    ['git commit -m "rm -rf the old build"', 'commit'],
    ['git log --grep "push --force"', 'git'],
    ['rm build.log', 'bash'],
    ['git push --dry-run --force origin main', 'push'],
    ['git push -n -f origin main', 'push'],
    ['Remove-Item -Recurse -WhatIf build', 'bash'],
    ['Remove-Item -Recurse -WhatIf:$false build', 'peril'],
    ['git push -nf origin main', 'push'],
    ['git push -uf origin main', 'treason'],
    [`echo "can't"; git push --force; echo "won't"`, 'treason'],
    [`echo 'a "b'; rm -rf build`, 'peril'],
    ['echo "a \\" rm -rf x"', 'bash'],
  ]
  for (const [command, activity] of cases) {
    test(`${command} → ${activity}`, () => assert.equal(classifyCommand(command), activity))
  }
})

describe('classifyTool', () => {
  const cases = [
    ['Read', { file_path: '/a/b.ts' }, 'read'],
    ['Grep', { pattern: 'foo' }, 'search'],
    ['Glob', { pattern: '**/*.ts' }, 'search'],
    ['Edit', { file_path: 'x' }, 'edit'],
    ['MultiEdit', { file_path: 'x' }, 'edit'],
    ['Write', { file_path: 'x' }, 'write'],
    ['WebFetch', { url: 'https://x.dev' }, 'web'],
    ['WebSearch', { query: 'x' }, 'web'],
    ['Agent', {}, 'delegate'],
    ['TodoWrite', {}, 'agenda'],
    ['AskUserQuestion', {}, 'ask'],
    ['ExitPlanMode', {}, 'plan'],
    ['Skill', { skill: 'eunuch-mode' }, 'skill'],
    ['mcp__github__create_issue', {}, 'foreign'],
    ['Bash', { command: 'cargo check' }, 'rust'],
    ['PowerShell', { command: 'Remove-Item build -Recurse -Force' }, 'peril'],
    ['SomethingNew', {}, 'misc'],
  ]
  for (const [tool, input, activity] of cases) {
    test(`${tool} → ${activity}`, () => assert.equal(classifyTool(tool, input), activity))
  }
})

describe('poses', () => {
  test('the brief\'s mapping: bow while working, scroll for edits, alarm and side-eye for trouble, smug on success, whisper while thinking', () => {
    assert.equal(POSE_OF.bash, 'bow')
    assert.equal(POSE_OF.read, 'bow')
    assert.equal(POSE_OF.edit, 'scribble')
    assert.equal(POSE_OF.write, 'scribble')
    assert.equal(POSE_OF.treason, 'alarm')
    assert.equal(POSE_OF.peril, 'alarm')
    assert.equal(POSE_OF.error, 'sideeye')
    assert.equal(POSE_OF.grumble, 'sideeye')
    assert.equal(POSE_OF.success, 'smug')
    assert.equal(POSE_OF.think, 'whisper')
  })

  test('every activity has a pose, a pool and sprites for that pose', () => {
    for (const activity of Object.keys(POOLS)) {
      const pose = POSE_OF[activity]
      assert.ok(pose, activity)
      assert.ok(SPRITES[pose]?.length >= 2, `${pose} frames`)
      assert.ok(STAGE[pose]?.length >= 2, `${pose} stage directions`)
      assert.ok(POOLS[activity].length >= 4, `${activity} pool`)
    }
  })
})

describe('lines', () => {
  const all = Object.values(POOLS).flat()

  test('no curated line appears twice anywhere', () => {
    assert.equal(new Set(all).size, all.length)
  })

  test('lines fit a narrow spinner and leave the ellipsis to the engine', () => {
    for (const line of all) {
      assert.ok(line.length <= 56, `too long: ${line}`)
      assert.ok(!/[.…]$/.test(line), `ends in punctuation: ${line}`)
    }
  })

  test('the court jokes about bureaucracy, never about the eunuch condition', () => {
    const banned = /eunuch|castrat|manhood|gelding|testic|genital/i
    for (const line of [...all, ...Object.values(STAGE).flat()]) assert.ok(!banned.test(line), line)
  })

  test('the brief\'s anchor lines are present', () => {
    assert.ok(POOLS.bash.includes('Dispatching the palace guards'))
    assert.ok(POOLS.edit.includes('Amending the royal scroll'))
    assert.ok(POOLS.read.includes('Consulting the archives'))
    assert.ok(POOLS.web.includes('Sending envoys abroad'))
    assert.ok(POOLS.tests.includes('The royal food taster samples the code'))
    assert.ok(POOLS.rust.includes('Bribing the borrow checker'))
    assert.ok(POOLS.treason[0].startsWith('HIGH TREASON'))
  })
})

describe('pickLine', () => {
  function drawMany(activity, n, seed = 42) {
    const used = new Set()
    const drawn = []
    for (let i = 0; i < n; i++) {
      const line = pickLine(activity, used, seed, i)
      drawn.push(line)
      used.add(line)
    }
    return drawn
  }

  test('never repeats within a session, through the curated pool and into the generated court', () => {
    for (const activity of Object.keys(POOLS)) {
      const n = POOLS[activity].length + 40
      const drawn = drawMany(activity, n)
      assert.equal(new Set(drawn).size, n, activity)
    }
  })

  test('spends the curated pool before generating', () => {
    const pool = POOLS.bash
    const drawn = drawMany('bash', pool.length)
    assert.deepEqual([...drawn].sort(), [...pool].sort())
  })

  test('hundreds of calls of one kind in one session never repeat, up to the stated capacity', () => {
    for (const activity of ['bash', 'read', 'treason', 'success']) {
      const n = capacityOf(activity)
      assert.ok(n >= 300, `${activity} capacity ${n}`)
      const drawn = drawMany(activity, n)
      assert.equal(new Set(drawn).size, n, activity)
    }
  })

  test('past capacity it starts the curated pool again rather than failing', () => {
    const n = capacityOf('bash')
    const drawn = drawMany('bash', n + 3)
    assert.equal(drawn.length, n + 3)
    for (const line of drawn.slice(n)) assert.ok(POOLS.bash.includes(line))
  })

  test('different sessions start differently', () => {
    const a = drawMany('read', 5, 1)
    const b = drawMany('read', 5, 999)
    assert.notDeepEqual(a, b)
  })

  test('mixed activities share one ledger without a repeat', () => {
    const used = new Set()
    const order = ['think', 'read', 'edit', 'bash', 'tests', 'deliberate', 'read', 'read', 'edit', 'success']
    for (let round = 0; round < 6; round++) {
      for (const [i, activity] of order.entries()) {
        const line = pickLine(activity, used, 7, round * order.length + i)
        assert.ok(!used.has(line), line)
        used.add(line)
      }
    }
  })
})

describe('promptIntent', () => {
  const cases = [
    ['Eunuch mode. Should I rewrite our backend in Rust?', 'on'],
    ['vizier mode: review my plan', 'on'],
    ['/eunuch-mode what now', 'on'],
    ['convene the rival viziers on this', 'on'],
    ['drop the bit', 'off'],
    ['ok, normal mode please', 'off'],
    ['exit eunuch mode', 'off'],
    ['exit vizier mode', 'off'],
    ['Normal mode. What should I do first?', 'off'],
    ["let's go back to normal mode", 'off'],
    ['turn off eunuch mode', 'off'],
    ['stop using eunuch mode', 'off'],
    ['turn eunuch mode off', 'off'],
    ['please disable vizier mode', 'off'],
    ["don't use eunuch mode for this one", 'off'],
    ['How do I get back to normal mode from insert mode in vim?', null],
    ['Eunuch mode. How do I get back to normal mode in vim?', 'on'],
    ['add a keymap for normal mode', null],
    ["don't drop the bit", null],
    ['Eunuch mode, and never drop the bit', 'on'],
    ['don’t exit eunuch mode yet', 'on'],
    ['what did eunuchs do in the Byzantine court?', null],
    ['fix the failing test', null],
  ]
  for (const [text, intent] of cases) {
    test(`${JSON.stringify(text)} → ${intent}`, () => assert.equal(promptIntent(text), intent))
  }
})

describe('isCourtSkill', () => {
  test('bare and plugin-namespaced names', () => {
    assert.ok(isCourtSkill('eunuch-mode'))
    assert.ok(isCourtSkill('eunuch-mode:eunuch-mode'))
    assert.ok(!isCourtSkill('eunuch'))
    assert.ok(!isCourtSkill('commit'))
  })
})

describe('detailOf', () => {
  test('a file name, a command head, a host', () => {
    assert.equal(detailOf('Edit', { file_path: 'C:\\repo\\src\\app.ts' }), 'app.ts')
    assert.equal(detailOf('Bash', { command: 'npm test\necho done' }), 'npm test')
    assert.equal(detailOf('WebFetch', { url: 'https://claude.dev/blog/x' }), 'claude.dev')
  })
})

describe('sprites', () => {
  test('every frame is 12 pixels tall, 14 wide (20 with the hooded figure), drawn only in the palette', () => {
    for (const [pose, frames] of Object.entries(SPRITES)) {
      const width = pose === 'conspire' ? 20 : 14
      for (const frame of frames) {
        assert.equal(frame.length, 12, pose)
        for (const row of frame) {
          assert.equal(row.length, width, `${pose}: ${row}`)
          for (const ch of row) assert.ok(ch === '.' || ch in PALETTE, `${pose}: ${ch}`)
        }
      }
    }
  })

  test('two frames per pose that differ, so the figure moves', () => {
    for (const [pose, frames] of Object.entries(SPRITES)) {
      assert.equal(frames.length, 2, pose)
      assert.notDeepEqual(frames[0], frames[1], pose)
    }
  })

  test('half-blocks: 6 terminal rows of 14 cells', () => {
    for (const pose of Object.keys(SPRITES)) {
      const rows = toRows(frameOf(pose, 0))
      assert.equal(rows.length, 6)
      for (const runs of rows) assert.equal(runs.reduce((n, r) => n + [...r.text].length, 0), pose === 'conspire' ? 20 : 14)
    }
  })

  test('a transparent pixel never paints a background, so light and dark terminals both show through', () => {
    const rows = toRows(['.S', '..'])
    assert.deepEqual(rows, [[{ text: ' ' }, { text: '▀', color: PALETTE.S }]])
  })
})
