'use strict';

const { execSync } = require('child_process');

function have(bin) {
  try {
    execSync(process.platform === 'win32' ? `where ${bin}` : `command -v ${bin}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

module.exports = function lintCommand(p) {
  void have;
  if (new RegExp('^backend/.*\\.py$').test(p) && require('fs').existsSync(p)) {
    const ruffBin = require('path').join('backend', '.venv', process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'ruff.exe' : 'ruff');
    if (require('fs').existsSync(ruffBin)) return `"${ruffBin}" check "${p}"`;
  }
  if (new RegExp('^frontend/.*\\.(t|j)sx?$').test(p) && require('fs').existsSync(p)) {
    const eslintBin = require('path').join('frontend', 'node_modules', '.bin', process.platform === 'win32' ? 'eslint.cmd' : 'eslint');
    if (require('fs').existsSync(eslintBin)) return `"${eslintBin}" "${p}"`;
  }
  return null;
};
