import { BookOpen, Check, ChevronDown, ChevronRight, CircleHelp, Code2, File, Folder, FolderOpen, Lightbulb, Menu, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { chapters, getLesson, getLessonNumber, lessons } from './lessons';
import LessonWorkspace from './components/LessonWorkspace';
import Quiz from './components/Quiz';
import CourseMark from './components/CourseMark';
import ResourceLinks from './components/ResourceLinks';
import ThemeToggle from './components/ThemeToggle';

interface Location { lessonId: string; scenarioId: string; step: number }
const progressKey = 'rust-first-principles:completed:v1';
const exampleProgressKey = 'rust-first-principles:examples:v1';
const exampleIds = lessons.flatMap((lesson) => lesson.scenarios.map((scenario) => `${lesson.id}/${scenario.id}`));

function readLocation(): Location {
  const [id, scenarioId, stepText] = window.location.hash.replace(/^#\/?/, '').split('/');
  const lesson = getLesson(id);
  const scenario = lesson.scenarios.find((s) => s.id === scenarioId) ?? lesson.scenarios[0];
  const requestedStep = Number(stepText ?? 1) - 1;
  return { lessonId: lesson.id, scenarioId: scenario.id, step: Number.isFinite(requestedStep) ? Math.max(0, Math.min(scenario.steps.length - 1, Math.floor(requestedStep))) : 0 };
}

function readProgress(storageKey = progressKey, allowedIds = lessons.map((lesson) => lesson.id)): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === 'string' && allowedIds.includes(id)))] : [];
  } catch { return []; }
}

export default function App() {
  const [location, setLocation] = useState(readLocation);
  const [completed, setCompleted] = useState(readProgress);
  const [completedExamples, setCompletedExamples] = useState(() => readProgress(exampleProgressKey, exampleIds));
  const [view, setView] = useState<'explore' | 'quiz'>('explore');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const guide = useRef<HTMLDialogElement>(null);
  const whyDialog = useRef<HTMLDialogElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const lesson = getLesson(location.lessonId);
  const scenario = lesson.scenarios.find((s) => s.id === location.scenarioId) ?? lesson.scenarios[0];
  const sectionNumber = getLessonNumber(lesson.id);
  const isLastStep = location.step === scenario.steps.length - 1;
  const lessonIndex = lessons.indexOf(lesson);
  const chapter = chapters.find((c) => c.id === lesson.chapter)!;
  const nextLesson = lessons[(lessonIndex + 1) % lessons.length];

  const navigate = useCallback((lessonId: string, scenarioId: string, step = 0) => {
    const next = { lessonId, scenarioId, step };
    setLocation(next);
    window.location.hash = `/${lessonId}/${scenarioId}/${step + 1}`;
  }, []);

  const selectLesson = (id: string) => {
    const next = getLesson(id);
    navigate(next.id, next.scenarios[0].id);
    setView('explore');
    setSidebarOpen(false);
    main.current?.focus();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const goToStep = useCallback((step: number) => {
    navigate(lesson.id, scenario.id, Math.min(scenario.steps.length - 1, Math.max(0, step)));
  }, [lesson.id, scenario.id, scenario.steps.length, navigate]);

  useEffect(() => {
    const onHashChange = () => { setLocation(readLocation()); setView('explore'); };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => { document.title = `${sectionNumber} ${lesson.title} — Learn Rust From First Principles`; }, [lesson.title, sectionNumber]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 801px)');
    const closeDrawer = () => { if (desktop.matches) setSidebarOpen(false); };
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, []);
  useEffect(() => { try { localStorage.setItem(progressKey, JSON.stringify(completed)); } catch { /* Learning still works without storage. */ } }, [completed]);
  useEffect(() => {
    if (isLastStep) {
      const id = `${lesson.id}/${scenario.id}`;
      setCompletedExamples((ids) => ids.includes(id) ? ids : [...ids, id]);
    }
  }, [isLastStep, lesson.id, scenario.id]);
  useEffect(() => { try { localStorage.setItem(exampleProgressKey, JSON.stringify(completedExamples)); } catch { /* Examples still work without storage. */ } }, [completedExamples]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && sidebarOpen) { setSidebarOpen(false); menuButton.current?.focus(); return; }
      const target = event.target as HTMLElement;
      if (event.ctrlKey || event.metaKey || event.altKey || guide.current?.open || whyDialog.current?.open || sidebarOpen || view !== 'explore' || target.closest('input, textarea, select, [role="tablist"]') || target.isContentEditable) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); goToStep(location.step + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); goToStep(location.step - 1); }
      if (event.key.toLowerCase() === 'r' && !target.closest('button, a')) { event.preventDefault(); goToStep(0); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [location.step, goToStep, sidebarOpen, view]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebar.current?.querySelector<HTMLElement>('button, a')?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = [...(sidebar.current?.querySelectorAll<HTMLElement>('button, a') ?? [])].filter((item) => item.getClientRects().length > 0);
      const first = items[0]; const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', trap); };
  }, [sidebarOpen]);

  const switchView = (next: 'explore' | 'quiz') => setView(next);
  const complete = () => setCompleted((ids) => ids.includes(lesson.id) ? ids : [...ids, lesson.id]);

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus(); }}>Skip to lesson</a>
    <header className="site-header">
      <div className="brand"><button ref={menuButton} className="icon-button mobile-menu" aria-label="Open course navigation" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu size={21} /></button><a href="#/stack-and-heap/string/1" onClick={() => { setView('explore'); }} className="brand-link" aria-label="Learn Rust From First Principles home"><CourseMark /><span className="brand-name">Learn Rust <span>From First Principles</span></span></a></div>
      <nav className="top-nav" aria-label="Main navigation"><a className="top-nav-link selected" href={`#/${lesson.id}/${scenario.id}/${location.step + 1}`} onClick={() => switchView('explore')}><BookOpen size={16} /> Learn</a><button className="top-nav-link" onClick={() => { guide.current?.showModal(); }}><Lightbulb size={16} /> The approach</button></nav>
      <div className="header-links"><ResourceLinks resource={lesson.resource} /></div>
      <ThemeToggle />
    </header>

    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close course navigation" onClick={() => setSidebarOpen(false)} />}
    <aside ref={sidebar} className={`sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Course navigation" role={sidebarOpen ? 'dialog' : undefined} aria-modal={sidebarOpen ? true : undefined}>
      <div className="sidebar-top"><span className="course-label"><Folder size={19} fill="currentColor" /> Course</span><span className="course-total">{lessons.length} lessons</span><button className="icon-button mobile-menu" aria-label="Close course navigation" onClick={() => { setSidebarOpen(false); menuButton.current?.focus(); }}><X size={19} /></button></div>

      <nav aria-label="Chapters">{chapters.map((chapterItem) => {
        const chapterLessons = lessons.filter((l) => l.chapter === chapterItem.id);
        const isCollapsed = collapsed.includes(chapterItem.id);
        return <section className="chapter-nav" key={chapterItem.id}>
          <button className="chapter-toggle" aria-expanded={!isCollapsed} aria-controls={`chapter-${chapterItem.id}`} onClick={() => setCollapsed((ids) => isCollapsed ? ids.filter((id) => id !== chapterItem.id) : [...ids, chapterItem.id])}>
            <ChevronDown size={14} className={isCollapsed ? 'collapsed-chevron' : ''} />
            <span className={`chapter-icon chapter-icon-${chapterItem.id}`}>{isCollapsed ? <Folder size={20} /> : <FolderOpen size={20} />}</span>
            <span className="chapter-name"><span className="chapter-number">{Number(chapterItem.number)}.</span> {chapterItem.id === 'memory' ? 'Memory' : 'Ownership'}</span>
            <span className="chapter-completion">{chapterLessons.filter((l) => completed.includes(l.id)).length}/{chapterLessons.length}</span>
          </button>
          <div id={`chapter-${chapterItem.id}`} hidden={isCollapsed} className="chapter-lessons">{chapterLessons.map((l) => <a key={l.id} href={`#/${l.id}/${l.scenarios[0].id}/1`} className={`lesson-link ${l.id === lesson.id ? 'active' : ''} ${completed.includes(l.id) ? 'is-complete' : ''}`} aria-current={l.id === lesson.id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); selectLesson(l.id); }}><File size={14} className="lesson-file" /><span className="lesson-number">{getLessonNumber(l.id)}</span><span>{l.title}</span>{completed.includes(l.id) && <Check size={13} className="lesson-completed" />}</a>)}</div>
        </section>;
      })}</nav>
      <div className="coming-next"><span className="eyebrow">THE ROAD AHEAD</span><span>Lifetimes & traits <span className="soon-badge">Later</span></span></div>
      <div className="sidebar-bottom"><div className="progress-label"><span>Your progress</span><strong>{completed.length}<span> / {lessons.length}</span></strong></div><div className="progress-track" role="progressbar" aria-label="Completed lessons" aria-valuenow={completed.length} aria-valuemin={0} aria-valuemax={lessons.length}><span style={{ width: `${completed.length / lessons.length * 100}%` }} /></div></div>
    </aside>

    <main id="main-content" ref={main} tabIndex={-1}>
      <div className="breadcrumb"><span>{Number(chapter.number)}. {lesson.chapter === 'memory' ? 'Memory' : 'Ownership'}</span><ChevronRight size={13} /><span>{sectionNumber} {lesson.title}</span></div>
      <div className="lesson-heading"><div><h1><span className="lesson-title-number">{sectionNumber}</span> {lesson.title}<span className="heading-period">.</span></h1><p>{lesson.subtitle}</p></div></div>

      <div className="lesson-view-tabs" role="tablist" aria-label="Lesson activity" onKeyDown={(event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); const next = view === 'explore' ? 'quiz' : 'explore'; switchView(next); document.getElementById(`tab-${next}`)?.focus(); } }}>
        <button id="tab-explore" role="tab" aria-selected={view === 'explore'} aria-controls="explore-panel" tabIndex={view === 'explore' ? 0 : -1} className={view === 'explore' ? 'active' : ''} onClick={() => switchView('explore')}><Code2 size={17} /> Explore the code</button>
        <button id="tab-quiz" role="tab" aria-selected={view === 'quiz'} aria-controls="quiz-panel" tabIndex={view === 'quiz' ? 0 : -1} className={view === 'quiz' ? 'active' : ''} onClick={() => switchView('quiz')}><CircleHelp size={17} /> Check your understanding <span className={`quiz-count ${completed.includes(lesson.id) ? 'is-complete' : ''}`}>{completed.includes(lesson.id) ? <Check size={12} /> : lesson.questions.length}</span></button>
      </div>

      <div id="explore-panel" role="tabpanel" aria-labelledby="tab-explore" hidden={view !== 'explore'}>
        <div className="workspace-card">
          <div className="scenario-tabs" role="tablist" aria-label="Code examples" onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const current = lesson.scenarios.indexOf(scenario);
            const index = event.key === 'Home' ? 0 : event.key === 'End' ? lesson.scenarios.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + lesson.scenarios.length) % lesson.scenarios.length;
            navigate(lesson.id, lesson.scenarios[index].id); document.getElementById(`scenario-${lesson.scenarios[index].id}`)?.focus();
          }}>{lesson.scenarios.map((item, index) => <button key={item.id} id={`scenario-${item.id}`} role="tab" aria-selected={scenario.id === item.id} aria-controls="scenario-panel" tabIndex={scenario.id === item.id ? 0 : -1} className={`${scenario.id === item.id ? 'active' : ''} ${completedExamples.includes(`${lesson.id}/${item.id}`) ? 'is-complete' : ''}`} aria-description={completedExamples.includes(`${lesson.id}/${item.id}`) ? 'Completed example' : undefined} onClick={() => { navigate(lesson.id, item.id); }}><span className="scenario-number">0{index + 1}</span>{item.title}{completedExamples.includes(`${lesson.id}/${item.id}`) && <Check size={13} />}{item.result.kind === 'error' && <span className="error-example-dot" title="Compiler error example" />}</button>)}</div>
          <LessonWorkspace key={`${lesson.id}-${scenario.id}`} scenario={scenario} stepIndex={location.step} sectionNumber={sectionNumber} onSelectStep={goToStep} onShowWhy={() => whyDialog.current?.showModal()} />
        </div>

      </div>

      <div id="quiz-panel" role="tabpanel" aria-labelledby="tab-quiz" hidden={view !== 'quiz'}><Quiz key={lesson.id} lesson={lesson} complete={completed.includes(lesson.id)} onComplete={complete} onNext={() => selectLesson(nextLesson.id)} /></div>

    </main>

    <dialog ref={whyDialog} className="guide-dialog why-dialog" aria-labelledby="why-title" onClick={(event) => { if (event.target === whyDialog.current) whyDialog.current.close(); }}><div className="guide-content"><div className="guide-top"><span className="eyebrow">{sectionNumber} · THE PROBLEM BEFORE THE SYNTAX</span><button className="icon-button" aria-label="Close why this exists" onClick={() => whyDialog.current?.close()}><X size={20} /></button></div><h2 id="why-title">Why {lesson.title.toLowerCase()}?</h2><p>{lesson.problem}</p><h3>The job it does</h3><p>{lesson.principle}</p><h3>When you reach for it</h3><p>{lesson.trigger}</p><h3>Keep these ideas separate</h3><p>{lesson.distinction}</p></div></dialog>

    <dialog ref={guide} className="guide-dialog" aria-labelledby="guide-title" onClick={(event) => { if (event.target === guide.current) guide.current.close(); }}><div className="guide-content"><div className="guide-top"><span className="eyebrow">A NOTE ON LEARNING</span><button className="icon-button" aria-label="Close learning approach" onClick={() => guide.current?.close()}><X size={20} /></button></div><span className="guide-symbol"><Sparkles size={30} /></span><h2 id="guide-title">Understand before<br />you memorize.</h2><div className="approach-scope"><p><strong>This is not a Rust syntax course.</strong></p><p>It assumes you already know programming and focuses on why Rust’s core ideas exist, how they work, and what happens under the hood.</p></div><p>Less memorizing. More seeing. Most Rust rules make sense once you see the problem they prevent, so we start there.</p><ol><li><strong>Find the problem.</strong> Open “Why this exists” for the problem a concept solves.</li><li><strong>Build the picture.</strong> Click the marked code lines to see their memory states. Use Run to reveal the prepared terminal result.</li><li><strong>Change one thing.</strong> Switch tabs to compare a working example with a useful failure.</li><li><strong>Make a prediction.</strong> Choose an answer to get immediate feedback. Each question has its own tab, and the reasoning stays beside it.</li></ol><div className="guide-note"><strong>A small, honest learning tool.</strong><p>Examples and results are prepared and verified during development. There is no live Rust compiler here. Your quiz and example progress stays in this browser’s local storage; there is no account or sync. Learn at your own pace.</p></div><button className="button primary" onClick={() => guide.current?.close()}>Let’s make sense of Rust</button></div></dialog>
  </>;
}
