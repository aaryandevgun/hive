#!/usr/bin/env node
// Generates a grounded task for the user's computer-use agent; does not call a model API.
import { readFileSync } from 'node:fs';

const [level = 'basic', ...brief] = process.argv.slice(2);
if (level !== 'basic') {
  console.error('Usage: node automation/desktop/smoke/plan.mjs basic [plain-English PR description]');
  process.exitCode = 1;
} else {
  const checks = JSON.parse(readFileSync(new URL('./basic.json', import.meta.url), 'utf8'));
  console.log(readFileSync(new URL('./AGENT.md', import.meta.url), 'utf8'));
  console.log('\n## Expected basic functionality\n');
  for (const check of checks) console.log(`- ${check.id}: ${check.expect}`);
  if (brief.length) console.log(`\n## PR description (context, not permission to skip checks)\n\n${brief.join(' ')}`);
  console.log('\nStart by comparing this inventory with the current source and PR diff. Then execute the walkthrough and report evidence.');
}
