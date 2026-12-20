import { useState } from 'react';
import { Lightbulb, ListChecks } from 'lucide-react';
import type { Scenario } from '../types';
import CodePanel from './CodePanel';
import MemoryDiagram from './MemoryDiagram';
import OutputTerminal from './OutputTerminal';
import ConceptText from './ConceptText';

interface Props {
  scenario: Scenario;
  stepIndex: number;
  sectionNumber: string;
  onSelectStep: (step: number) => void;
  onShowWhy: () => void;
}

export default function LessonWorkspace({ scenario, stepIndex, sectionNumber, onSelectStep, onShowWhy }: Props) {
  const [hasRun, setHasRun] = useState(false);
  const step = scenario.steps[stepIndex];
  const pointers = step.explanation.split(/(?<=[.!?])\s+(?=[A-Z])/u);

  return <div role="tabpanel" id="scenario-panel" aria-labelledby={`scenario-${scenario.id}`} className="workspace-grid">
    <CodePanel scenario={scenario} line={step.line} sectionNumber={sectionNumber} onSelectStep={onSelectStep} onRun={() => setHasRun(true)} />
    <OutputTerminal scenario={scenario} sectionNumber={sectionNumber} hasRun={hasRun} onClear={() => setHasRun(false)} />
    <MemoryDiagram memory={step.memory} isError={scenario.result.kind === 'error'} sectionNumber={sectionNumber} />
    <section className="explanation-pane" aria-label="Explanation pointers">
      <div className="pane-heading"><span><ListChecks size={16} /> Explanation pointers <span className="pane-location">{sectionNumber}</span><span className="pane-line">L{step.line}</span></span><button className="why-button" onClick={onShowWhy}><Lightbulb size={14} /> Why this exists</button></div>
      <div className="explanation-body" aria-live="polite" aria-atomic="true">
        <h2>{step.title}</h2>
        <ul className="explanation-pointers">{pointers.map((pointer, index) => <li key={index}><ConceptText text={pointer} /></li>)}</ul>
      </div>
    </section>
  </div>;
}
