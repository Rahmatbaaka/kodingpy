let lastRequestTime = 0;

async function throttlePiston() {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < 250) {
    await new Promise((resolve) => setTimeout(resolve, 250 - elapsed));
  }
  lastRequestTime = Date.now();
}

async function runPythonCode({ source_code, input_data = '', time_limit_ms = 2000 }) {
  const limitMs = Number(time_limit_ms) || 2000;

  const runnerScript = `
import tracemalloc, time, sys, runpy, traceback

tracemalloc.start()
_start = time.perf_counter()
_exit_code = 0
try:
    runpy.run_path("solution.py", run_name="__main__")
except SystemExit as e:
    _exit_code = e.code if isinstance(e.code, int) else 1
except Exception:
    traceback.print_exc()
    _exit_code = 1
finally:
    _ms = round((time.perf_counter() - _start) * 1000, 2)
    _kb = round(tracemalloc.get_traced_memory()[1] / 1024, 2)
    tracemalloc.stop()
    sys.stderr.write(f"\\n__METRICS__:{_ms}:{_kb}:{_exit_code}")
`;

  await throttlePiston();

  const response = await fetch('https://emkc.org/api/v2/piston/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: 'python',
      version: '3.10.0',
      files: [
        { name: 'runner.py', content: runnerScript },
        { name: 'solution.py', content: source_code },
      ],
      stdin: String(input_data || ''),
      run_timeout: Math.min(limitMs + 1000, 5000),
    }),
  });

  if (!response.ok) {
    return {
      status: 'Runtime Error',
      execution_time: 0,
      memory_used: 0,
      stdout: '',
      stderr: `Piston API error: HTTP ${response.status}`,
    };
  }

  const data = await response.json();
  const run = data.run || {};
  const rawStderr = run.stderr || '';
  const stdout = run.stdout || '';

  let execution_time = 0;
  let memory_used = 0;
  let exitCode = run.code ?? 0;
  let cleanStderr = rawStderr;

  const match = rawStderr.match(/__METRICS__:([\d.]+):([\d.]+):(\d+)/);
  if (match) {
    execution_time = parseFloat(match[1]);
    memory_used = parseFloat(match[2]);
    exitCode = parseInt(match[3], 10);
    cleanStderr = rawStderr.replace(/\n?__METRICS__:[\d.]+:[\d.]+:\d+/, '').trim();
  }

  let status = 'Accepted';
  if (run.signal === 'SIGKILL' || execution_time > limitMs) {
    status = 'Time Limit Exceeded';
  } else if (exitCode !== 0) {
    status = 'Runtime Error';
  }

  return {
    status,
    execution_time,
    memory_used,
    stdout,
    stderr: cleanStderr,
  };
}

module.exports = { runPythonCode };