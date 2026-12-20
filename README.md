# Learn Rust From First Principles

**Understand the problem before the syntax.** An interactive, static Rust learning site built with React, TypeScript, Vite, and SVG. No login, database, API, or browser compiler.

Site: [Learn Rust From First Principles](https://learn-rust-from-first-principles.deep033.dev/). Read [context.md](context.md) for the agreed design, interactions, and guidance for future changes.

## Run locally

Use Node.js 22 LTS (Node 18.19+ also works with the pinned toolchain).

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Build and preview the static production bundle:

```sh
npm run build
npm run preview
```

The deployable site is `dist/`. Its assets are bundled locally; it does not fetch fonts, lessons, or results from an external service.

## What's included

Two chapters with five lessons, 15 code examples, and 10 questions:

| Chapter | Lessons |
| --- | --- |
| 1. Memory | 1.1 Stack & heap; 1.2 scope & cleanup |
| 2. Ownership | 2.1 Bindings & mutability; 2.2 move vs. copy; 2.3 borrowing |

Each lesson starts with a problem, then builds a mental model through code and memory diagrams. Example tabs isolate one change at a time. Click a marked code line to inspect its memory state and explanation. Lesson numbers follow the chapter hierarchy throughout the course tree, title, workspace panels, and quiz. The palette uses light beige surfaces, brown text, and restrained mustard accents, with an original R monogram. Memory folders are dusty blue; Ownership folders are mauve. Muted clay, sage, blue, and lilac distinguish the code, terminal, layout, and explanation panels through soft header tints and borders.

The desktop workspace fits the viewport with four independent boxes: code and layout view on top, terminal and explanation pointers below. Inspect marked code lines directly to update the memory view and explanation. On phones, the boxes stack vertically so their contents remain readable. “Why this exists” opens the broader lesson context in a dialog. There are no reading-time estimates.

The layout diagram uses compact raised cards and capped scaling so its labels stay close to the editor’s text size on wide screens. New or changed cards briefly pop into place; reduced-motion preferences disable the animation. The top-right moon/sun button switches all four panel interiors between light and dark surfaces. Diagram cards keep their pastel fills and dark labels in both themes. Questions, answers, and explanations use strong text contrast, with bold emphasis on key concepts. The first visit follows the system color preference; a chosen mode is saved in this browser.

“Check your understanding” shows one question per tab, with the question on the left and its reasoning on the right. Selecting an answer immediately explains why that choice is correct or wrong; there is no submit button. Selections stay in place when switching question tabs. All current questions and feedback fit the desktop quiz without scrolling. Blue marks exploration, purple marks quiz navigation, and green marks completed examples, correct questions, and completed lessons.

- Click a marked code line to inspect it. There is no automatic playback.
- Click **Run** to reveal the prepared output or compiler error in a separate terminal box below the code. Running keeps the inspected line and memory state unchanged. **Clear terminal** clears the result; switching examples starts a fresh terminal.
- Use Left/Right to step and R to restart when focus is outside controls. Code lines are keyboard buttons that work with Enter and Space.
- Use Left/Right or Home/End within the example tabs to switch examples.
- Share the current lesson, example, and step with its hash URL.
- Quiz completion and completed examples are saved only in browser local storage; deleting site data clears them.
- On narrow screens the navigation becomes a drawer and the diagram arranges memory regions vertically.
- Keyboard focus, reduced motion, descriptive SVG text, and radio-group quizzes are supported.
- The top-right header shows links to [Amardeep’s portfolio](https://deep033.dev/), the companion Rust playground, the website source, and the current lesson’s Rust Book reference. Links wrap into rows on smaller screens and stay visible without a dropdown.

The teaching approach and scope are collected under **The approach**: this is not a Rust syntax course. It assumes the learner already knows programming and focuses on why Rust’s core ideas exist, how they work, and what happens under the hood.

The output and diagnostic panels contain **prepared results**, not live execution. Invalid examples depict compiler reasoning and explicitly show that the whole program is rejected. The diagrams are conceptual: they do not promise actual addresses, field order, allocator behavior, or optimized stack/register placement.

## Verify changes

```sh
npm run check          # TypeScript
npm run build          # TypeScript + production bundle
npm test              # browser interaction tests
npm run verify:rust    # compile every example and check output/error code + line
```

Rust verification requires `rustc` on PATH. It writes temporary files outside the source tree and checks examples with Rust edition 2021. No Rust compiler is part of the deployed application.

Browser tests use system Google Chrome when `/usr/bin/google-chrome` exists. Otherwise install Playwright's Chromium once:

```sh
npx playwright install chromium
npm test
```

Set `CHROME_PATH` to use another Chrome/Chromium executable. CI runs the build, browser tests, and Rust example verification.

## Add a lesson

Lesson content is data in [`src/lessons.ts`](src/lessons.ts). Types are defined in [`src/types.ts`](src/types.ts). Add a lesson to an existing chapter, or add another chapter and extend the `Lesson.chapter` union.

A lesson supplies (its chapter-based number is derived automatically):

1. The problem, principle, when to use it, and a useful distinction.
2. Example tabs with complete Rust snippets and prepared output or error codes.
3. Steps, each with a code line, explanation, takeaway, and stack/heap state.
4. Multiple-choice questions, correct answer indices, a general explanation, and feedback for each answer option.
5. An official reference for further reading.

`MemoryDiagram` renders stack values, String metadata, heap ownership, references, moved bindings, and released allocations. A String's capacity is shown as a lower bound. Logical heap labels identify allocations without claiming a physical address remains fixed during growth. Types move unless they implement `Copy`; heap allocation alone does not determine this behavior.

After editing examples, run `npm run verify:rust` and `npm test` before building.

## Deploy with GitHub + Cloudflare

The project builds to static files. Hosting settings are managed outside this repository; local builds and CI checks do not themselves deploy the site.

For Cloudflare Pages, connect this GitHub repository under **Workers & Pages**, then use:

| Setting | Value |
| --- | --- |
| Production branch | `main` (or your chosen branch) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Repository root |
| Environment variable | `NODE_VERSION=22` |

Once Git integration is connected, pushes to the production branch rebuild the site; other branches can receive preview deployments. Hash routing works on static hosts without server rewrites. The relative Vite base also allows deploying `dist/` under a GitHub Pages repository path.

Cloudflare now recommends Workers with static assets for new sites as well. If using Workers, configure `dist` as the static assets directory. This app needs no Worker application logic, bindings, or secrets.

See [Cloudflare Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) and [static assets on Workers](https://developers.cloudflare.com/workers/static-assets/).

## Learning references

- [The Rust Book: ownership, stack and heap, moves and copies](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html)
- [The Rust Book: references and borrowing](https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html)
- [The Rust Book: variables, mutability, and shadowing](https://doc.rust-lang.org/book/ch03-01-variables-and-mutability.html)
- [Rust Playground companion repository](https://github.com/amardeep033/Rust-Playground)

The layout takes inspiration from [Designed to Scale](https://designed-to-scale.vercel.app/) while using its own design, content, and diagrams. The final design decisions are recorded in [context.md](context.md).
