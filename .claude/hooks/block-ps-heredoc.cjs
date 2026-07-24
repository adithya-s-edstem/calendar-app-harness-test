#!/usr/bin/env node
'use strict';

const { readPayload, block, allow } = require('./_util.cjs');

const OPEN_DELIM = /@['"]\s*$/m;
const CLOSE_DELIM = /^['"]@/m;

(async () => {
  const payload = await readPayload();
  const cmd = String((payload.tool_input && payload.tool_input.command) || '');
  if (!cmd.trim()) return allow();

  if (OPEN_DELIM.test(cmd) && CLOSE_DELIM.test(cmd)) {
    return block(
      `PowerShell here-string syntax (@'...'@ / @"..."@) detected in a Bash-tool command. ` +
        `The Bash tool is POSIX sh (Git Bash), not PowerShell — this form is not a heredoc there ` +
        `and leaks a stray @ into the command. Use "git commit -F <file>" or a POSIX heredoc ` +
        `instead (e.g. git commit -F - <<'EOF' ... your message ... EOF). ` +
        `The @'...'@ form is only valid in the PowerShell tool.`
    );
  }
  return allow();
})();
