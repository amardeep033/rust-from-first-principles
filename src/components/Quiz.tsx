import { Check, CircleHelp, ListChecks, X } from 'lucide-react';
import { useState } from 'react';
import type { Lesson } from '../types';
import { Highlight } from './CodePanel';
import { getLessonNumber } from '../lessons';
import ConceptText from './ConceptText';

export default function Quiz({ lesson, complete, onComplete, onNext }: { lesson: Lesson; complete: boolean; onComplete: () => void; onNext: () => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const question = lesson.questions[questionIndex];
  const selected = answers[questionIndex];
  const answered = selected !== undefined;
  const correct = answered && selected === question.answer;
  const correctCount = lesson.questions.filter((item, index) => answers[index] === item.answer).length;
  const allCorrect = correctCount === lesson.questions.length;
  const sectionNumber = getLessonNumber(lesson.id);

  const choose = (option: number) => {
    const next = { ...answers, [questionIndex]: option };
    setAnswers(next);
    if (lesson.questions.every((item, index) => next[index] === item.answer)) onComplete();
  };
  const goToQuestion = (index: number) => {
    setQuestionIndex(index);
    document.getElementById(`question-tab-${lesson.id}-${index}`)?.focus();
  };

  return <section className="quiz-section" aria-label="Check your understanding">
    <div className="scenario-tabs question-tabs" role="tablist" aria-label="Quiz questions" onKeyDown={(event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? lesson.questions.length - 1 : (questionIndex + (event.key === 'ArrowRight' ? 1 : -1) + lesson.questions.length) % lesson.questions.length;
      goToQuestion(index);
    }}>
      {lesson.questions.map((item, index) => {
        const hasAnswer = answers[index] !== undefined;
        const isCorrect = hasAnswer && answers[index] === item.answer;
        return <button key={index} id={`question-tab-${lesson.id}-${index}`} role="tab" aria-selected={questionIndex === index} aria-controls="question-panel" aria-description={hasAnswer ? isCorrect ? 'Correct' : 'Try another answer' : 'Unanswered'} tabIndex={questionIndex === index ? 0 : -1} className={`${questionIndex === index ? 'active' : ''} ${hasAnswer ? isCorrect ? 'is-correct' : 'is-wrong' : ''}`} onClick={() => setQuestionIndex(index)}>
          {hasAnswer ? isCorrect ? <Check size={14} /> : <X size={14} /> : <CircleHelp size={14} />} Question {index + 1}
        </button>;
      })}
    </div>

    <div id="question-panel" role="tabpanel" aria-labelledby={`question-tab-${lesson.id}-${questionIndex}`} className="quiz-question-layout">
      <section className="question-panel" aria-label="Current question">
        <div className="pane-heading"><span><CircleHelp size={16} /> Question {questionIndex + 1} of {lesson.questions.length}</span><span className="pane-location">{sectionNumber}</span></div>
        <div className="question-body">
          <fieldset className="question" key={questionIndex}>
            <legend>{question.prompt}</legend>
            {question.code && <pre className="quiz-code"><code><Highlight code={question.code} /></code></pre>}
            <div className="quiz-options">{question.options.map((option, optionIndex) => {
              const chosen = selected === optionIndex;
              return <label key={optionIndex} className={`quiz-option ${chosen ? correct ? 'selected correct' : 'selected wrong' : ''}`}>
                <input type="radio" name={`${lesson.id}-q${questionIndex}`} value={optionIndex} checked={chosen} onChange={() => choose(optionIndex)} />
                <span className="option-letter" aria-hidden="true">{String.fromCharCode(65 + optionIndex)}</span><span><ConceptText text={option} /></span>{chosen ? correct ? <Check size={18} /> : <X size={18} /> : null}
              </label>;
            })}</div>
          </fieldset>
        </div>
      </section>

      <section className={`quiz-feedback ${answered ? correct ? 'correct' : 'wrong' : ''}`} aria-label="Answer explanation">
        <div className="pane-heading"><span>{answered ? correct ? <Check size={16} /> : <X size={16} /> : <ListChecks size={16} />}{answered ? correct ? 'Why this is correct' : 'Why this is wrong' : 'Explanation'}</span><span className="pane-location">{sectionNumber}</span></div>
        <div className="feedback-body" aria-live="polite" aria-atomic="true">
          {answered ? <>
            <div className={`feedback-status ${correct ? 'correct' : 'wrong'}`}>{correct ? <Check size={20} /> : <X size={20} />}<h2>{correct ? 'That’s correct.' : 'Not quite.'}</h2></div>
            <div className="chosen-answer"><span>You selected {String.fromCharCode(65 + selected)}</span><p><ConceptText text={question.options[selected]} /></p></div>
            <p className="answer-explanation"><ConceptText text={question.feedback[selected]} /></p>
            <div className="answer-rule"><h3>The rule</h3><p><ConceptText text={question.explanation} /></p></div>
          </> : <div className="feedback-empty"><CircleHelp size={29} /><p>Select an answer to see why it is correct or wrong.</p></div>}
        </div>
      </section>
    </div>

    <div className="quiz-actions"><span className={`quiz-status ${allCorrect || complete ? 'is-complete' : ''}`} role="status">{allCorrect ? <><Check size={15} /> Lesson complete · {correctCount} of {lesson.questions.length} correct</> : `${correctCount} of ${lesson.questions.length} correct`}</span>{allCorrect && <button className="button complete-button" onClick={onNext}>Continue learning <Check size={16} /></button>}</div>
  </section>;
}
