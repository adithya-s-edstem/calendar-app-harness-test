#!/usr/bin/env node
'use strict';

const { execSync } = require('child_process');
const { readPayload, allow, surfaceToModel, extractFileEdit } = require('./_util.cjs');

function run(cmd) {
  try {
    execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return null;
  } catch (e) {
    return ((e.stdout || '') + (e.stderr || '')).trim() || `lint failed: ${cmd}`;
  }
}

let lintCommand = () => null;
try {
  lintCommand = require('./stack-lint-rules.cjs');
} catch {
  void 0;
}

(async () => {
  const payload = await readPayload();
  const { filePath } = extractFileEdit(payload);
  if (!filePath) return allow();

  const cmd = lintCommand(filePath);
  if (!cmd) return allow();

  const out = run(cmd);
  if (out) {
    return surfaceToModel(
      `Linter flagged ${filePath} — fix before moving on (this would fail CI):\n${out.slice(0, 2000)}`
    );
  }
  return allow();
})();
