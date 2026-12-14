import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execute } from './process.mjs';

async function withRun(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'hive-smoke-process-'));
  const options = { cwd: dir, timeout: 3000, logPath: path.join(dir, 'run.log') };
  try { await fn(options); } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('preserves nonzero exits and flushes both output streams', () => withRun(async options => {
  const result = await execute(process.execPath, ['-e', 'console.log("out"); console.error("err"); process.exitCode = 7'], options);
  assert.equal(result.code, 7);
  assert.equal(result.timedOut, false);
  assert.match(readFileSync(options.logPath, 'utf8'), /out/);
  assert.match(readFileSync(options.logPath, 'utf8'), /err/);
}));
test('missing tools are failures, not skipped successes', () => withRun(async options => {
  const result = await execute(path.join(options.cwd, 'does-not-exist'), [], options);
  assert.notEqual(result.code, 0);
  assert.match(result.error, /ENOENT/);
}));
test('a hanging command times out and cannot pass', () => withRun(async options => {
  const result = await execute(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { ...options, timeout: 150 });
  assert.equal(result.timedOut, true);
  assert.notEqual(result.code, 0);
}));
