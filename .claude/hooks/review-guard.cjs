#!/usr/bin/env node
'use strict';

const path = require('path');
const { readPayload, block, allow, permit } = require('./_util.cjs');

const FILE_WRITE_TOOLS = new Set(['Write', 'Edit', 'NotebookEdit']);
const NETWORK_TOOLS = new Set(['WebFetch', 'WebSearch']);

(async () => {
  const payload = await readPayload();
  const tool = payload.tool_name || '';

  if (NETWORK_TOOLS.has(tool)) {
    return block(`Review session: the '${tool}' tool is disabled — the session has no network egress.`);
  }

  if (FILE_WRITE_TOOLS.has(tool)) {
    const bodyFile = process.env.REVIEW_BODY_FILE ? path.resolve(process.env.REVIEW_BODY_FILE) : '';
    const ti = payload.tool_input || {};
    const target = path.resolve(String(ti.file_path || ti.path || ''));
    if (tool === 'Write' && bodyFile && target === bodyFile) {
      return permit('writing the review body to REVIEW_BODY_FILE');
    }
    return block(
      `Review session: the only file the session may write is the review body at ` +
        `${bodyFile || '(REVIEW_BODY_FILE unset)'}; '${tool}' to ${target} is refused.`
    );
  }

  return allow();
})();
