#!/usr/bin/env node
'use strict';

const REDACT = /\b(gh[pousr]_[A-Za-z0-9]{8,}|sk-ant-[A-Za-z0-9_-]{8,}|x-access-token:[^@\s"']+)/g;

function brief(obj, max = 200) {
  let s;
  try { s = JSON.stringify(obj); } catch { s = String(obj); }
  s = s.replace(REDACT, '[redacted]');
  return s.length > max ? s.slice(0, max) + '…' : s;
}

function out(line) { process.stdout.write(line + '\n'); }

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, nl);
    buffer = buffer.slice(nl + 1);
    render(line);
  }
});
process.stdin.on('end', () => { if (buffer.trim()) render(buffer); });

function render(line) {
  if (!line.trim()) return;
  let ev;
  try { ev = JSON.parse(line); } catch { out(line.replace(REDACT, '[redacted]')); return; }

  switch (ev.type) {
    case 'system':
      if (ev.subtype === 'init') out(`[session] model=${ev.model || '?'} permissionMode=${ev.permissionMode || ev.permission_mode || '?'}`);
      return;
    case 'assistant': {
      const content = (ev.message && ev.message.content) || [];
      for (const block of content) {
        if (block.type === 'tool_use') out(`[tool] ${block.name} ${brief(block.input)}`);
        else if (block.type === 'text' && block.text.trim()) {
          for (const l of block.text.trim().split('\n')) out(`       ${l}`);
        }
      }
      return;
    }
    case 'user': {
      const content = (ev.message && ev.message.content) || [];
      for (const block of content) {
        if (block.type === 'tool_result' && block.is_error) {
          out(`[tool-error] ${brief(block.content, 300)}`);
        }
      }
      return;
    }
    case 'result': {
      out('');
      out('================ REVIEW RESULT ================');
      out(String(ev.result || '(no result text)').replace(REDACT, '[redacted]'));
      out('===============================================');
      const u = ev.usage || {};
      out(`[done] subtype=${ev.subtype} turns=${ev.num_turns ?? '?'} duration=${ev.duration_ms ? Math.round(ev.duration_ms / 1000) + 's' : '?'} tokens_out=${u.output_tokens ?? '?'}`);
      return;
    }
    default:
      out(`[${ev.type}] ${brief(ev)}`);
  }
}
