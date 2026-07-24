#!/usr/bin/env node
'use strict';

const { readPayload, block, allow } = require('./_util.cjs');

const RULES = [
  ['pipe-to-shell from the network (curl|wget | sh)', /\b(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?(ba)?sh\b/i, 'Download to a file, inspect it, then run it.'],
  ['force push', /\bgit\s+push\b[^\n]*--force(?!-with-lease)\b|\bgit\s+push\b[^\n]*\s-f\b/i, 'Use --force-with-lease, and never against main.'],
  ['bypassing git hooks', /\bgit\s+commit\b[^\n]*\s(?:-n|--no-verify)\b|\bgit\s+push\b[^\n]*\s--no-verify\b/i, 'Hooks exist to catch bad changes early — fix the cause instead.'],
  ['irreversible history rewrite', /\bgit\s+(filter-branch|reflog\s+expire)\b/i, 'This permanently rewrites history; prefer a new commit.'],
  ['world-writable chmod', /\bchmod\s+(-[a-zR]+\s+)*0?777\b/i, 'Grant the narrowest permissions that work.'],
  ['disabling TLS verification', /\b(curl\s+(-k|--insecure)|git\s+-c\s+http\.sslverify=false)\b/i, null],
  ['piping secrets to the network', /\b(cat|type)\b[^\n]*\.(env|pem|key)\b[^\n]*\|\s*(curl|wget|nc)\b/i, null],
];

function isDangerousTarget(tok) {
  return (
    tok === '/' ||
    tok === '/*' ||
    tok === '~' ||
    tok === '~/' ||
    tok === '$HOME' ||
    tok.startsWith('$HOME/') ||
    tok === '.' ||
    tok === '*'
  );
}

function dangerousRm(cmd) {
  const invocations = cmd.match(/\brm\b[^\n;|&]*/gi) || [];
  for (const inv of invocations) {
    const tokens = inv.replace(/^rm\b/i, '').trim().split(/\s+/).filter(Boolean);
    let recursive = false;
    let force = false;
    const targets = [];
    for (const tok of tokens) {
      if (tok === '--recursive') recursive = true;
      else if (tok === '--force') force = true;
      else if (/^--/.test(tok)) continue;
      else if (/^-[A-Za-z]+$/.test(tok)) {
        if (/r/i.test(tok)) recursive = true;
        if (/f/i.test(tok)) force = true;
      } else {
        targets.push(tok);
      }
    }
    if (recursive && force && targets.some(isDangerousTarget)) return true;
  }
  return false;
}

(async () => {
  const payload = await readPayload();
  const cmd = String((payload.tool_input && payload.tool_input.command) || '');
  if (!cmd.trim()) return allow();

  if (dangerousRm(cmd)) {
    return block(
      `Refusing 'rm -rf' against a root/home/glob target in: ${cmd.slice(0, 120)}. ` +
        `Scope the delete to an explicit project subdirectory.`
    );
  }

  for (const [label, re, hint] of RULES) {
    if (re.test(cmd)) {
      return block(`Blocked unsafe command (${label}): ${cmd.slice(0, 120)}.${hint ? ' ' + hint : ''}`);
    }
  }
  return allow();
})();
