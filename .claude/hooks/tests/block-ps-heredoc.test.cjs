'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, '..', 'block-ps-heredoc.cjs');

let passed = 0,
  failed = 0;
function ok(cond, msg) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function bash(command) {
  const payload = { tool_name: 'Bash', tool_input: { command } };
  return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), encoding: 'utf8' }).status;
}

ok(bash("git commit -m @'\nSubject line\n\nBody\n'@") === 2, "git commit -m @'...'@ is blocked");
ok(bash('git commit -m @"\nSubject line\n"@') === 2, 'git commit -m @"..."@ is blocked');
ok(bash("cat > f <<X; printf @'\nx\n'@") === 2, "the @'...'@ form mid-command is blocked");

ok(bash('') === 0, 'empty command is allowed');
ok(bash("git commit -F - <<'EOF'\nSubject line\n\nBody\nEOF") === 0, 'a POSIX heredoc is allowed');
ok(bash('git commit -m "normal commit"') === 0, 'ordinary git commit is allowed');
ok(bash('npm install') === 0, 'npm install is allowed');
ok(bash("echo 'user@example.com'") === 0, 'an @ mid-line (email) is allowed');
ok(bash('echo "@"') === 0, 'a lone @ before a closing quote at EOL is allowed (opening signal only)');
ok(bash('git commit -m "handle the @"') === 0, 'a commit message ending in a literal @ is allowed');
ok(bash("echo 'bar@'") === 0, "a single-quoted arg ending in @ is allowed");
ok(bash('cat > f <<EOF\n"@context": "x"\nEOF') === 0, 'a column-0 "@key heredoc line (JSON-LD) is allowed (closing signal only)');
ok(bash("'@ trailing") === 0, "a lone closing '@ fragment is allowed (closing signal only)");

console.log(`\nblock-ps-heredoc: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
