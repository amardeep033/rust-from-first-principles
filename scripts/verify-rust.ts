import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { lessons } from '../src/lessons';

// This is a development check. No compiler or process runner ships in the app.
const directory = mkdtempSync(join(tmpdir(), 'rust-first-principles-'));
let failures = 0;
let total = 0;
try {
  for (const lesson of lessons) {
    for (const scenario of lesson.scenarios) {
      total++;
      const name = `${lesson.id}-${scenario.id}`;
      const source = join(directory, 'main.rs');
      const binary = join(directory, 'example');
      writeFileSync(source, scenario.code);
      const compiled = spawnSync('rustc', ['--edition=2021', '--error-format=json', source, '-o', binary], { encoding: 'utf8' });
      if (compiled.error) throw compiled.error;
      let passed = false;
      if (scenario.result.kind === 'output') {
        if (compiled.status === 0) {
          const run = spawnSync(binary, [], { encoding: 'utf8', timeout: 5000 });
          passed = run.status === 0 && run.stdout.trimEnd() === scenario.result.text;
          if (!passed) console.error(`Output mismatch: expected ${JSON.stringify(scenario.result.text)}, received ${JSON.stringify(run.stdout)}`);
        } else console.error(compiled.stderr);
      } else {
        const diagnostics = compiled.stderr.split('\n').filter(Boolean).map((line) => JSON.parse(line));
        passed = compiled.status !== 0 && diagnostics.some((diagnostic) => diagnostic.code?.code === scenario.result.code && diagnostic.spans.some((span: { is_primary: boolean; line_start: number }) => span.is_primary && span.line_start === scenario.result.line));
        if (!passed) console.error(compiled.stderr);
      }
      console.log(`${passed ? 'PASS' : 'FAIL'} ${name} (${scenario.result.kind === 'error' ? scenario.result.code : 'stdout verified'})`);
      if (!passed) failures++;
    }
  }
} finally { rmSync(directory, { recursive: true, force: true }); }
console.log(`\n${total - failures}/${total} Rust examples verified.`);
if (failures) process.exitCode = 1;
