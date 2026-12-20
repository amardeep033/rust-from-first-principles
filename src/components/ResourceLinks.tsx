import { BookOpen, ExternalLink, Github } from 'lucide-react';
import type { Lesson } from '../types';

export default function ResourceLinks({ resource }: { resource: Lesson['resource'] }) {
  return <nav className="resource-links" aria-label="External links">
      <a href="https://deep033.dev/" target="_blank" rel="noreferrer"><ExternalLink size={16} /> My portfolio</a>
      <a href="https://github.com/amardeep033/Rust-Playground" target="_blank" rel="noreferrer"><Github size={16} /> Companion Rust playground</a>
      <a href="https://github.com/amardeep033/rust-from-first-principles" target="_blank" rel="noreferrer"><Github size={16} /> Source on GitHub</a>
      <a href={resource.href} target="_blank" rel="noreferrer" title={resource.title}><BookOpen size={16} /> The Rust Book</a>
  </nav>;
}
