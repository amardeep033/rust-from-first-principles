import { Terminal, Trash2 } from 'lucide-react';
import type { Scenario } from '../types';

export default function OutputTerminal({ scenario, sectionNumber, hasRun, onClear }: { scenario: Scenario; sectionNumber: string; hasRun: boolean; onClear: () => void }) {
  const { result } = scenario;
  return <section className={`output-terminal ${hasRun ? result.kind : ''}`} aria-label="Example terminal">
    <div className="terminal-heading"><span className="terminal-active-tab"><Terminal size={14} /> Terminal <span className="pane-location">{sectionNumber}</span></span><span className="prepared-badge">Prepared result</span><button className="icon-button" aria-label="Clear terminal" onClick={onClear} disabled={!hasRun} title="Clear terminal"><Trash2 size={14} /></button></div>
    <div className="terminal-body" aria-live="polite" aria-atomic="true">
      <div className="terminal-command"><span className="terminal-prompt">~/rust/lesson $</span><span>{hasRun ? 'cargo run' : <span className="terminal-caret" aria-hidden="true">▌</span>}</span></div>
      {hasRun ? <div className="result-content">
        {result.kind === 'error' ? <>
          <pre className="compiler-error">error[{result.code}]: {result.text}</pre>
          <p className="error-location">  --&gt; main.rs:{result.line}</p>
          <details className="compiler-help"><summary>Compiler hint</summary><p>{result.help}</p></details>
          <p className="terminal-exit error">Compilation failed. No program output.</p>
        </> : <>
          <p className="terminal-build"><span>Finished</span> dev profile</p>
          <pre className="program-output">{result.text}</pre>
          <p className="terminal-exit">Process exited with code 0.</p>
        </>}
      </div> : <p className="terminal-ready">Ready when you are. Click <strong>Run</strong> to see the result.</p>}
    </div>
  </section>;
}
