import { Check, Copy, FileCode2, Terminal } from 'lucide-react';
import { useState } from 'react';
import type { Scenario } from '../types';

export function Highlight({ code }: { code: string }) {
  const tokens = code.split(/(\/\/.*|"(?:\\.|[^"\\])*"|\b(?:fn|let|mut|pub|return|struct|impl|use)\b|\b(?:String|Box|Vec|i32|usize|str)\b|\b\d+\b|\b\w+!)/g);
  return <>{tokens.map((token, i) => {
    let kind = '';
    if (token.startsWith('//')) kind = 'comment';
    else if (token.startsWith('"')) kind = 'string';
    else if (/^(fn|let|mut|pub|return|struct|impl|use)$/.test(token)) kind = 'keyword';
    else if (/^(String|Box|Vec|i32|usize|str)$/.test(token)) kind = 'type';
    else if (/^\d+$/.test(token)) kind = 'number';
    else if (token.endsWith('!')) kind = 'macro';
    return <span key={i} className={kind ? `syntax-${kind}` : undefined}>{token}</span>;
  })}</>;
}

export default function CodePanel({ scenario, line, sectionNumber, onSelectStep, onRun }: { scenario: Scenario; line: number; sectionNumber: string; onSelectStep: (step: number) => void; onRun: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const lineSteps = new Map(scenario.steps.map((step, index) => [step.line, index]));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(scenario.code);
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 1800);
    } catch { setCopyError(true); }
  };

  return <section className="code-pane" aria-label="Rust code example">
    <div className="pane-heading editor-heading"><span className="editor-file-tab"><FileCode2 size={16} /> main.rs <span className="pane-location">{sectionNumber}</span></span><div className="editor-actions"><button className="icon-button" onClick={copy} aria-label={copied ? 'Code copied' : 'Copy code'} title="Copy code">{copied ? <Check size={16} /> : <Copy size={16} />}</button><button className="run-button" onClick={onRun} title="Show this example’s prepared output or compiler error"><Terminal size={15} /> Run</button></div></div>
    <div className="code-area" tabIndex={0} aria-label="Rust code. Marked lines can be clicked to inspect memory.">
      <div className="code-content">{scenario.code.split('\n').map((text, index) => {
        const stepIndex = lineSteps.get(index + 1);
        const content = <><span className="line-marker" aria-hidden="true">{stepIndex !== undefined ? '◆' : ''}</span><span className="line-number" aria-hidden="true">{index + 1}</span><code><Highlight code={text || ' '} /></code></>;
        const className = `code-line ${line === index + 1 ? 'is-current' : ''} ${stepIndex !== undefined ? 'is-interactive' : ''}`;
        return stepIndex !== undefined ? <button key={index} type="button" className={className} aria-label={`Inspect line ${index + 1}: ${text.trim()}`} aria-pressed={line === index + 1} onClick={() => onSelectStep(stepIndex)}>{content}</button> : <div key={index} className={className}>{content}</div>;
      })}</div>
    </div>
    <div className="code-footnote"><span className="active-line-mark" />Click a marked line to inspect its memory state.</div>
    {copyError && <p className="copy-error" role="status">Select the code to copy it; clipboard access is unavailable.</p>}
  </section>;
}
