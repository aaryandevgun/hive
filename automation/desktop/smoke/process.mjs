import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';

// Wait for the log to flush before reporting completion. Kill the process tree on
// timeout so a stuck compiler or app does not survive the smoke run.
export async function execute(command, args, { cwd, env = {}, timeout, logPath }) {
  const log = createWriteStream(logPath);
  await new Promise((resolve, reject) => { log.once('open', resolve); log.once('error', reject); });
  const start = Date.now();
  return new Promise(resolve => {
    const child = spawn(command, args, {
      cwd, env: { ...process.env, ...env }, windowsHide: false,
      detached: process.platform !== 'win32',
    });
    let error = '', timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (!child.pid) return;
      if (process.platform === 'win32') {
        const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
        killer.on('error', () => child.kill());
      } else {
        try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
      }
    }, timeout);
    child.stdout?.on('data', data => log.write(data));
    child.stderr?.on('data', data => log.write(data));
    child.on('error', e => { error = e.message; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      log.end(error, () => resolve({ code, signal, timedOut, error, durationMs: Date.now() - start }));
    });
  });
}
