'use strict';

const { execFileSync } = require('child_process');

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function assertNumber(value, label) {
  if (!/^[1-9]\d*$/.test(String(value))) {
    fail(`${label} must be a positive integer, got: ${JSON.stringify(value)}`);
  }
}

function runGh(args, { input } = {}) {
  try {
    return execFileSync('gh', args, {
      encoding: 'utf8',
      input,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (err) {
    const stderr = (err && err.stderr) || '';
    const stdout = (err && err.stdout) || '';
    fail(`gh ${args.join(' ')} failed:\n${(stderr + stdout).trim() || err.message}`);
  }
}

module.exports = { fail, assertNumber, runGh };
