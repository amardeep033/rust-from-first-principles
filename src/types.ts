export interface StackSlot {
  id: string;
  name: string;
  type: string;
  value?: string;
  fields?: { label: string; value: string }[];
  status?: 'moved' | 'inactive' | 'borrowed' | 'mut';
  pointsTo?: string;
}

export interface HeapBlock {
  id: string;
  value: string;
  owner: string;
  freed?: boolean;
}

export interface MemoryState {
  stack: StackSlot[];
  heap: HeapBlock[];
  frame?: string;
  note: string;
}

export interface Step {
  title: string;
  label: string;
  line: number;
  explanation: string;
  takeaway: string;
  memory: MemoryState;
}

export interface Scenario {
  id: string;
  title: string;
  code: string;
  result: { kind: 'output' | 'error'; text: string; code?: string; line?: number; help?: string };
  steps: Step[];
}

export interface Question {
  prompt: string;
  code?: string;
  options: string[];
  answer: number;
  explanation: string;
  feedback: string[];
}

export interface Lesson {
  id: string;
  chapter: 'memory' | 'ownership';
  title: string;
  subtitle: string;
  problem: string;
  principle: string;
  trigger: string;
  distinction: string;
  scenarios: Scenario[];
  questions: Question[];
  resource: { title: string; href: string };
}
