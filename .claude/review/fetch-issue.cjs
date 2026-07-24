#!/usr/bin/env node
'use strict';

const { assertNumber, runGh } = require('./_gh.cjs');

const issue = process.argv[2];
assertNumber(issue, 'issue number');

process.stdout.write(runGh(['issue', 'view', issue, '--json', 'title,body,labels,milestone,comments']));
