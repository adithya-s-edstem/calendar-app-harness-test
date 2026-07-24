'use strict';

const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, '..', 'review-guard.cjs');
const BODY_FILE = path.join(os.tmpdir(), 'review-body.md');

let passed = 0,
  failed = 0;
function ok(cond, msg) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function call(payload, env) {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, ...env },
  }).status;
}

ok(call({ tool_name: 'WebFetch', tool_input: { url: 'https://x' } }) === 2, 'WebFetch is blocked');
ok(call({ tool_name: 'WebSearch', tool_input: { query: 'x' } }) === 2, 'WebSearch is blocked');

ok(
  call({ tool_name: 'Edit', tool_input: { file_path: '/some/file.js' } }, { REVIEW_BODY_FILE: BODY_FILE }) === 2,
  'Edit to an arbitrary file is blocked'
);
ok(
  call({ tool_name: 'Write', tool_input: { file_path: '/some/other.js' } }, { REVIEW_BODY_FILE: BODY_FILE }) === 2,
  'Write to a non-body file is blocked'
);
ok(
  call({ tool_name: 'Write', tool_input: { file_path: BODY_FILE } }, { REVIEW_BODY_FILE: BODY_FILE }) === 0,
  'Write to REVIEW_BODY_FILE is permitted'
);
ok(
  call({ tool_name: 'Write', tool_input: { file_path: BODY_FILE } }, { REVIEW_BODY_FILE: '' }) === 2,
  'Write is blocked when REVIEW_BODY_FILE is unset'
);

ok(call({ tool_name: 'Bash', tool_input: { command: 'git diff' } }) === 0, 'Bash passes through');
ok(call({ tool_name: 'Read', tool_input: { file_path: '/x' } }) === 0, 'Read passes through');

console.log(`\nreview-guard: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
