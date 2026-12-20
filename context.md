# Project context

Recorded on 20 December 2026 from the build and design conversation. Read this alongside [README.md](README.md) before making future changes. This records the final agreed behavior; earlier mockups and intermediate designs were superseded.

## Identity and purpose

- Site name: **Learn Rust From First Principles**. Use this exact name in the header, accessible home-link label, browser titles, and application metadata.
- Public URL supplied by the owner: <https://learn-rust-from-first-principles.deep033.dev/>.
- Source repository: <https://github.com/amardeep033/rust-from-first-principles>.
- Portfolio: <https://deep033.dev/>.
- Companion Rust playground: <https://github.com/amardeep033/Rust-Playground>.
- This is an interactive explanation of Rust's mental models for people who already know programming. Teach the problem, why the idea exists, how it works, what happens underneath, when to use it, and common confusions.
- The learning approach belongs in the **The approach** dialog, including this wording:

  > This is not a Rust syntax course. It assumes you already know programming and focuses on why Rust’s core ideas exist, how they work, and what happens under the hood.

- Keep motivational copy such as “Less memorizing. More seeing.” in that dialog. Do not scatter slogans around the lesson workspace. Do not add reading-time estimates; learners set their own pace.

## Scope and stack

- Static React 19 + TypeScript application, built with Vite 6. SVG supplies the diagrams, and Lucide supplies UI icons.
- No account, backend, database, synchronization, live compiler, or external lesson API. The terminal reveals prepared, verified results rather than executing Rust in the browser.
- All app assets and lesson data are bundled locally. External links are ordinary links.
- Use the checked-in `package-lock.json`. `.nvmrc` and CI use Node 22; the pinned toolchain also runs on Node 18.19+.
- `vite.config.ts` uses `base: './'`. Hash routing allows static hosting without application-route rewrites.
- Do not add infrastructure, autoplay, search, authentication, or unrelated features without a new request.

## Current curriculum

Two chapters, five lessons, fifteen examples, and ten questions:

| Chapter | Lesson |
| --- | --- |
| 1. Memory | 1.1 Stack & heap |
| 1. Memory | 1.2 Scope & cleanup |
| 2. Ownership | 2.1 Bindings & mutability |
| 2. Ownership | 2.2 Move vs. copy |
| 2. Ownership | 2.3 Borrowing |

Keep chapter-based numbers visible in the course tree, breadcrumb, title, workspace panels, and quiz so learners always know their place. Derive numbers with `getLessonNumber` rather than hard-coding labels. “Lifetimes & traits” is only a later-topic note at present.

## Layout and navigation decisions

- Keep the desktop lesson workspace bounded to the viewport. Avoid page scrolling and unnecessary space above the lesson.
- **Explore the code** contains four separate boxes: code at top left, layout view at top right, terminal immediately below code, and explanation pointers below the layout view. The terminal must remain a separate panel.
- Phones use a stacked layout with page scrolling for readability; the no-scroll requirement concerns the desktop learning views.
- Preserve the activity tabs **Explore the code** and **Check your understanding**, and the example tabs within exploration.
- The bottom walkthrough timeline/stepper was explicitly removed. Do not restore it or add play/pause controls.
- The sidebar resembles a compact folder/file tree with collapsible chapters. Memory folders are dusty blue; Ownership folders are mauve.
- Use the original R monogram and matching favicon. Inspiration screenshots were style references, not permission to copy their exact symbol or assets.
- All external links stay expanded together at the top right: portfolio, companion playground, source repository, and the current lesson’s Rust Book reference. Do not restore a Links dropdown or move these links into the sidebar/footer.
- The moon/sun toggle stays at the far right. The header wraps neatly on small screens without hiding the external-link labels.

## Code and terminal behavior

- Clicking a marked code line selects its prepared memory state and explanation. Clearly highlight both the clickable lines and the current line.
- **Run** immediately reveals the example’s prepared output or compiler error. It does not advance the selected line or change the inspected memory state.
- **Clear terminal** clears the result. Switching examples starts a fresh terminal.
- There is no automatic walkthrough or real Rust execution in the deployed app.
- Left/Right can move between inspection steps; R restarts when focus is outside controls. Code-line buttons work with Enter and Space. Example tabs support Left/Right/Home/End.
- URLs use `#/lessonId/scenarioId/step`, with a one-based step in the URL. Missing or invalid values fall back safely and clamp to valid steps.

## Quiz behavior

- Show one question per tab. Keep the question/options on the left and the reasoning on the right on desktop.
- Selecting an option immediately shows why that specific answer is correct or wrong. There is no submit/check button.
- Keep selections when switching question tabs. Correct answers use green; wrong answers use a restrained rust/red accent.
- A lesson is completed once all its answers are correct. Then show **Continue learning**.
- All current questions and feedback must fit without scrolling at the tested desktop sizes, including 1280×720.
- Questions and feedback use strong contrast, with bold questions, headings, and key concepts. Colored status borders/icons must not make the answer text faint or difficult to read.
- `ConceptText` adds emphasis without changing the underlying lesson strings. Option-specific `feedback` is parallel to the question’s `options` array; `explanation` supplies the general rule.

## Color, typography, and theme

- Aim for colorful but subtle: beige surroundings, brown/near-black text, restrained mustard, and muted panel accents. Avoid a heavily yellow interface.
- Panel identities are clay for code, sage for terminal, blue for layout, and lilac for explanations. Blue marks exploration, purple marks quiz navigation, and green marks completion.
- **All four panel interiors follow the theme together**: light in light mode, dark in dark mode. Do not return to a permanent pair of dark panels beside a pair of light panels.
- Main reading text is near-black in light mode and high-contrast light text against dark backgrounds. Important terms stay bold in both themes.
- Code uses weight 600, with the selected line at 700. Light-mode syntax colors are deep and readable; dark-mode colors remain legible on dark surfaces. Keep secondary line numbers quieter.
- `src/styles.css` defines the light theme; `src/dark.css` contains overrides for `html[data-theme='dark']`.
- The initial theme follows the system preference. An explicit selection is saved locally, and the browser’s theme-color metadata updates with it.

## Memory diagram decisions

- Keep the diagram compact and minimal, with text close to the code’s size. Desktop SVG width is capped at 470px to prevent oversized labels and cards on large monitors.
- Use distinct stack, borrowed-value, and heap cards with dark, clear borders and dark labels.
- Diagram cards retain their pastel material colors and dark text in **both** themes, like the colored objects in the supplied inspiration. Surrounding panel backgrounds, headings, and connectors adapt to the theme.
- The final request added raised faces: soft gradients, a shallow darker base, a highlight, and a small shadow. Keep this depth subtle and preserve the compact dimensions.
- New or changed cards briefly pop into place; hover gives a small lift where hover is supported. There is no continuous animation. Reduced-motion preferences disable the animation and hover movement.
- Model labels such as “Conceptual memory” and “Compiler model · does not execute” live inside the question-mark help popover. Do not restore the permanent label above the diagram. Accessible SVG descriptions still identify the model.
- Brown connectors represent ownership; blue dashed connectors represent references. Faded cards represent moved or dropped values.
- Diagrams are conceptual. Do not claim physical addresses, field ordering, allocator behavior, or exact optimized stack/register placement. String capacity is a lower bound. Assignment follows `Copy`/move semantics, not a rule that heap values move and stack values copy.
- Invalid examples depict compiler reasoning; the complete program is rejected and does not execute.

## State and persistence

| Storage key | Meaning |
| --- | --- |
| `rust-first-principles:completed:v1` | Completed lesson IDs |
| `rust-first-principles:examples:v1` | Completed `lessonId/scenarioId` examples |
| `rust-first-principles:theme:v1` | Explicit light/dark preference |

Example completion is recorded on reaching its final inspection step. Quiz selections remain in component state for the current lesson; only completion, rather than individual selected answers, survives a reload. Preserve the storage keys when changing branding so existing progress is not lost. Malformed or unavailable storage must not prevent learning.

## File map

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Shell, course tree, lesson/activity/example tabs, hash navigation, progress, approach and lesson-context dialogs |
| `src/lessons.ts` | Curriculum, Rust snippets, steps, diagram states, results, quiz content, references, derived numbering |
| `src/types.ts` | Content interfaces |
| `src/components/LessonWorkspace.tsx` | Four-panel composition and independent Run state |
| `src/components/CodePanel.tsx` | Clickable code lines, highlighting, copy, Run |
| `src/components/OutputTerminal.tsx` | Prepared stdout/errors and clear behavior |
| `src/components/MemoryDiagram.tsx` | Responsive SVG, raised cards, state-change animation, diagram help |
| `src/components/Quiz.tsx` | Tabbed questions and immediate, per-option explanations |
| `src/components/ConceptText.tsx` | Bold emphasis on core terms |
| `src/components/ResourceLinks.tsx` | Expanded header links |
| `src/components/ThemeToggle.tsx`, `src/theme.ts` | Theme control, initialization, metadata, saved preference |
| `src/styles.css`, `src/dark.css` | Layout and theme styles |
| `src/components/CourseMark.tsx`, `public/favicon.svg` | Original branding |
| `scripts/verify-rust.ts` | Development-only Rust compilation/output/diagnostic verification |
| `tests/learning.spec.ts` | Browser interaction, responsive layout, progress, theme, and reading-contrast checks |
| `.github/workflows/ci.yml` | Build, Rust verification, and browser checks on push/PR |

## Verification and repository hygiene

```sh
npm ci
npm run build
npm run verify:rust
npm test -- --workers=2
```

Validation at the 20 December 2026 cleanup: the production build, all 20 browser tests, and all 15 Rust examples passed. Generated output was removed afterward; rerun these commands to regenerate it.

Rust verification needs `rustc` on PATH, uses edition 2021, and cleans up its temporary directory. Browser tests use system Chrome where available, otherwise Playwright Chromium. Set `CHROME_PATH` if needed; CI installs Chromium. The browser-test development server uses port 4173.

Before changing examples, keep compiler-error codes and primary line numbers aligned with the Rust verification script. Before changing layout or font weight, check the desktop no-scroll constraints, phone overflow, both themes, and reduced motion.

Commit the source, public assets, configuration, lockfile, CI, tests, scripts, README, and this context file. Generated `dist/`, test reports/results, TypeScript build info, dependencies, logs, local environment/credential files, and tool runtime state are ignored. The original `prompt`, `gpt`, and `image.png` scratch references are no longer present; do not restore stale README claims about retaining them.

The repository provides static-hosting instructions and CI, not hosting credentials or a deployment configuration. The public URL above was supplied by the owner; local preparation does not itself publish changes. Do not commit or push merely as part of a build or cleanup unless requested.
