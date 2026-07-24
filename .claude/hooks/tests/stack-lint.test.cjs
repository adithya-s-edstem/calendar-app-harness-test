'use strict';

const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, '..', 'stack-lint.cjs');

let passed = 0,
  failed = 0;
function ok(cond, msg) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function edit(filePath, content) {
  const payload = { tool_name: 'Edit', tool_input: { file_path: filePath, new_string: content || '' } };
  return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), encoding: 'utf8' }).status;
}

ok(edit('', '') === 0, 'no file path is allowed');
ok(edit('docs/notes.md', '# hi') === 0, 'markdown is allowed');
ok(edit('README.md', '# harness') === 0, 'root README is allowed');
ok(edit('backend/app/main.py', 'x = 1\n') === 0, 'python allowed when no stack rule matches');
ok(edit('frontend/src/App.tsx', 'export const X = () => null;') === 0, 'tsx allowed when no stack rule matches');
ok(edit(path.resolve('backend/app/main.py'), 'x = 1\n') === 0, 'absolute python path is allowed (no rule)');

const { extractFileEdit } = require('../_util.cjs');
const rel = extractFileEdit({ tool_input: { file_path: path.resolve('backend', 'app', 'main.py') } }).filePath;
ok(rel === 'backend/app/main.py', `absolute in-tree path relativized to forward slashes (got "${rel}")`);
ok(extractFileEdit({ tool_input: { file_path: 'backend/app/main.py' } }).filePath === 'backend/app/main.py', 'relative path passes through unchanged');
ok(extractFileEdit({ tool_input: {} }).filePath === '', 'missing file path stays empty');

const sessionRoot = path.join(os.tmpdir(), 'harness-session-root');
const editedUnderSession = path.join(sessionRoot, 'backend', 'app', 'main.py');
ok(
  extractFileEdit({ cwd: sessionRoot, tool_input: { file_path: editedUnderSession } }).filePath === 'backend/app/main.py',
  'relativizes against payload.cwd, not the hook subprocess process.cwd()'
);

console.log(`\nstack-lint: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
