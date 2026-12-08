const { spawn } = require('child_process');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const TEMP_DIR = path.join(__dirname, '..', 'temp');
const PYTHON_CMD = process.env.PYTHON_CMD || 'python';
const MAX_OUTPUT_BYTES = 256 * 1024;

function buildSafeEnv() {
  const safeEnv = {
    PYTHONIOENCODING: 'utf-8',
  };
  if (process.env.PATH) safeEnv.PATH = process.env.PATH;
  if (process.env.SystemRoot) safeEnv.SystemRoot = process.env.SystemRoot;
  if (process.env.SYSTEMROOT) safeEnv.SYSTEMROOT = process.env.SYSTEMROOT;
  return safeEnv;
}

async function runPythonCode({ source_code, input_data = '', time_limit_ms = 1000 }) {
  await fs.mkdir(TEMP_DIR, { recursive: true });

  const fileName = `run_${Date.now()}_${Math.floor(Math.random() * 100000)}.py`;
  const filePath = path.join(TEMP_DIR, fileName);

  await fs.writeFile(filePath, String(source_code || ''), 'utf8');

  const startTime = process.hrtime.bigint();

  try {
    return await new Promise((resolve) => {
      const child = spawn(PYTHON_CMD, ['-I', filePath], {
        cwd: os.tmpdir(),
        env: buildSafeEnv(),
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      let outputBytes = 0;
      let outputExceeded = false;
      let timedOut = false;
      let settled = false;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, Math.max(100, Number(time_limit_ms) || 1000));

      child.stdout.on('data', (chunk) => {
        outputBytes += chunk.length;
        if (outputBytes > MAX_OUTPUT_BYTES) {
          outputExceeded = true;
          child.kill('SIGKILL');
          return;
        }
        stdout += chunk.toString();
      });

      child.stderr.on('data', (chunk) => {
        outputBytes += chunk.length;
        if (outputBytes > MAX_OUTPUT_BYTES) {
          outputExceeded = true;
          child.kill('SIGKILL');
          return;
        }
        stderr += chunk.toString();
      });

      child.on('error', (err) => {
        const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
        finish({
          status: 'Runtime Error',
          stdout: '',
          stderr: err.message || 'Gagal menjalankan proses Python.',
          execution_time: Math.round(elapsedMs * 100) / 100,
          memory_used: 0,
        });
      });

      child.on('close', (code) => {
        const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
        const execution_time = Math.round(elapsedMs * 100) / 100;

        if (timedOut) {
          return finish({
            status: 'Time Limit Exceeded',
            stdout: stdout.trimEnd(),
            stderr: 'Waktu eksekusi melebihi batas.',
            execution_time,
            memory_used: 0,
          });
        }

        if (outputExceeded) {
          return finish({
            status: 'Runtime Error',
            stdout: stdout.trimEnd(),
            stderr: 'Output melebihi batas maksimal 256 KB.',
            execution_time,
            memory_used: 0,
          });
        }

        if (code !== 0 || stderr.trim().length > 0) {
          return finish({
            status: 'Runtime Error',
            stdout: stdout.trimEnd(),
            stderr: stderr.trim(),
            execution_time,
            memory_used: 0,
          });
        }

        return finish({
          status: 'OK',
          stdout: stdout.trimEnd(),
          stderr: '',
          execution_time,
          memory_used: 0,
        });
      });

      if (input_data !== undefined && input_data !== null) {
        child.stdin.write(String(input_data));
      }
      child.stdin.end();
    });
  } finally {
    await fs.unlink(filePath).catch(() => {});
  }
}

module.exports = { runPythonCode };
