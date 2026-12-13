#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, createWriteStream, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const source = path.join(root, 'automation/desktop');
const platform = process.platform;
const output = path.join(root, 'target/desktop-smoke', platform);
mkdirSync(output, { recursive: true });
// Do not let screenshots or result markers from an earlier run masquerade as new evidence.
for (const name of readdirSync(output)) {
  if (/\.png$|\.log$|^results\.json$/.test(name)) rmSync(path.join(output, name));
}
const results = { platform, arch: os.arch(), started: new Date().toISOString(), scope: 'isolated native rendering, not live integration', checks: [] };

async function run(id, command, args, timeout = 180_000, env = {}) {
  const log = createWriteStream(path.join(output, `${id}.log`));
  console.log(`Running ${id}`);
  const start = Date.now();
  const result = await new Promise(resolve => {
    const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env }, windowsHide: false });
    let error = '', timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeout);
    child.stdout?.on('data', data => log.write(data));
    child.stderr?.on('data', data => log.write(data));
    child.on('error', e => { error = e.message; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      log.end(error);
      resolve({ id, status: code === 0 && !timedOut && !error ? 'PASS' : id === 'native-ui' && code === 2 ? 'BLOCKED' : 'FAIL', code, signal, timedOut, error, durationMs: Date.now() - start, log: `${id}.log` });
    });
  });
  results.checks.push(result);
  console.log(`${result.status} ${id}`);
  if (result.status !== 'PASS') throw new Error(`${id} failed; see ${path.join(output, result.log)}`);
}

try {
  // Save checkout identity alongside evidence, including whether uncommitted changes were tested.
  await run('revision', 'git', ['rev-parse', 'HEAD']);
  await run('worktree', 'git', ['status', '--porcelain']);
  if (platform === 'darwin') {
    const cache = path.join(output, 'module-cache');
    mkdirSync(cache, { recursive: true });
    const combined = path.join(output, 'Smoke.swift');
    writeFileSync(combined, readFileSync(path.join(source, 'mac/HiveIDE.swift'), 'utf8').replace(/^@main\r?\n/gm, '') + '\n' + readFileSync(path.join(source, 'smoke/MacSmoke.swift'), 'utf8'));
    const binary = path.join(output, 'native-smoke');
    await run('build', 'swiftc', ['-parse-as-library', '-D', 'HIVE_SMOKE', '-module-cache-path', cache, '-target', `${os.arch() === 'arm64' ? 'arm64' : 'x86_64'}-apple-macos14`, combined, '-o', binary], 600_000);
    await run('chat-regressions', 'sh', [path.join(source, 'chat.test.sh')], 600_000, { CLANG_MODULE_CACHE_PATH: cache, SWIFT_MODULECACHE_PATH: cache });
    await run('native-ui', binary, [output], 90_000);
  } else if (platform === 'win32') {
    const build = path.join(output, 'bin');
    await run('build', 'dotnet', ['build', path.join(source, 'windows/HiveIDE.csproj'), '-c', 'Release', '-p:DesktopSmoke=true', '-o', build], 600_000);
    await run('native-ui', path.join(build, 'HiveIDE.exe'), [output], 90_000);
  } else {
    throw new Error(`Unsupported platform: ${platform}. Run on macOS and Windows; this is not a browser app.`);
  }
  const screenshots = readdirSync(output).filter(name => name.endsWith('.png'));
  if (screenshots.length !== 28) throw new Error(`Expected 28 fresh page screenshots, got ${screenshots.length}`);
  results.screenshots = screenshots;
  results.status = 'PASS';
} catch (error) {
  results.status = results.checks.at(-1)?.status === 'BLOCKED' ? 'BLOCKED' : 'FAIL';
  results.error = error.message;
  process.exitCode = 1;
  console.error(error.message);
} finally {
  results.finished = new Date().toISOString();
  writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(`Evidence: ${output}`);
}
