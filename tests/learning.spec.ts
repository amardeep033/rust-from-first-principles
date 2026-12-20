import { expect, test } from '@playwright/test';
import { lessons } from '../src/lessons';

test('clickable code lines update memory while Run reveals the terminal independently', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1.1 Stack & heap.');
  await expect(page.getByRole('img', { name: 'Stack and heap at the current step' })).toContainText('count');
  await expect(page.getByRole('img', { name: 'Stack and heap at the current step' })).not.toContainText('BUFFER A');
  await expect(page.locator('.diagram-mode')).toHaveCount(0);
  const diagramHelp = page.getByRole('button', { name: 'Explain the memory diagram' });
  await diagramHelp.click();
  await expect(page.locator('.memory-key')).toContainText('Conceptual memory');
  await diagramHelp.click();
  await expect(page.locator('.memory-key')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /play walkthrough|pause walkthrough/i })).toHaveCount(0);
  await page.getByRole('button', { name: /^Inspect line 3:/ }).click();
  await expect(page.getByRole('img', { name: 'Stack and heap at the current step' })).toContainText('BUFFER A');
  await expect(page.locator('.code-line.is-current')).toContainText('let message');
  await expect(page.getByRole('button', { name: /^Inspect line 3:/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.terminal-ready')).toBeVisible();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.program-output')).toHaveText('42: hello');
  await expect(page.locator('.code-line.is-current')).toContainText('let message');
  await page.getByRole('button', { name: /^Inspect line 2:/ }).click();
  await expect(page.getByRole('img', { name: 'Stack and heap at the current step' })).not.toContainText('BUFFER A');
  await expect(page.locator('.program-output')).toHaveText('42: hello');
  const codeBox = await page.getByRole('region', { name: 'Rust code example' }).boundingBox();
  const terminalBox = await page.getByRole('region', { name: 'Example terminal' }).boundingBox();
  expect(terminalBox!.y).toBeGreaterThan(codeBox!.y + codeBox!.height);
  expect(terminalBox!.x).toBeCloseTo(codeBox!.x, 0);
  await page.getByRole('button', { name: 'Clear terminal' }).click();
  await expect(page.locator('.program-output')).toHaveCount(0);
  await expect(page.locator('.terminal-ready')).toBeVisible();
  await page.getByRole('button', { name: /^Inspect line 3:/ }).click();
  await page.reload();
  await expect(page.locator('.code-line.is-current')).toContainText('let message');
  await expect(page.locator('.terminal-ready')).toBeVisible();
  await page.locator('main').focus();
  await page.keyboard.press('r');
  await expect(page.locator('.code-line.is-current')).toContainText('let count');
  expect(errors).toEqual([]);
});

for (const lesson of lessons) {
  test(`${lesson.title}: every scenario reveals its matching prepared result`, async ({ page }) => {
    await page.goto(`/#/${lesson.id}/${lesson.scenarios[0].id}/1`);
    for (const scenario of lesson.scenarios) {
      await page.getByRole('tab', { name: new RegExp(scenario.title) }).click();
      expect(await page.locator('.code-line code').allTextContents()).toEqual(scenario.code.split('\n').map((line) => line || ' '));
      await expect(page.locator('.terminal-ready')).toBeVisible();
      for (const line of new Set(scenario.steps.map((step) => step.line))) {
        await page.getByRole('button', { name: new RegExp(`^Inspect line ${line}:`) }).click();
        await expect(page.locator('.code-line.is-current code')).toHaveText(scenario.code.split('\n')[line - 1]);
      }
      await expect(page.locator('.terminal-ready')).toBeVisible();
      await page.getByRole('button', { name: 'Run', exact: true }).click();
      if (scenario.result.kind === 'error') {
        await expect(page.locator('.compiler-error')).toContainText(scenario.result.code!);
        await expect(page.getByText('No program output', { exact: false })).toBeVisible();
        await page.getByRole('button', { name: 'Explain the memory diagram' }).click();
        await expect(page.locator('.memory-key')).toContainText('Compiler model · does not execute');
        await page.getByRole('button', { name: 'Explain the memory diagram' }).click();
      } else await expect(page.locator('.program-output')).toHaveText(scenario.result.text);
    }
  });
}

test('quiz gives immediate feedback, retains answers between tabs, and saves completion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Check your understanding' }).click();
  await expect(page.locator('fieldset')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /submit|check my reasoning/i })).toHaveCount(0);
  await page.getByRole('radio').nth(0).check();
  await expect(page.locator('.quiz-feedback .pane-heading')).toContainText('Why this is wrong');
  await expect(page.locator('.answer-explanation')).toHaveText(lessons[0].questions[0].feedback[0]);
  await expect(page.getByRole('tab', { name: 'Question 1', exact: true })).toHaveClass(/is-wrong/);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('tab', { name: 'Question 2', exact: true }).click();
  await page.getByRole('radio').nth(1).check();
  await expect(page.locator('.quiz-feedback .pane-heading')).toContainText('Why this is correct');
  await expect(page.locator('.quiz-status')).toHaveText('1 of 2 correct');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('tab', { name: 'Question 1', exact: true }).click();
  await expect(page.getByRole('radio').nth(0)).toBeChecked();
  await page.getByRole('radio').nth(1).check();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await expect(page.locator('.quiz-status')).toContainText('Lesson complete');
  await expect(page.getByRole('tab', { name: 'Question 1', exact: true })).toHaveClass(/is-correct/);
  await expect(page.getByRole('tab', { name: 'Question 2', exact: true })).toHaveClass(/is-correct/);
  await expect(page.getByRole('link', { name: '1.1 Stack & heap', exact: true })).toHaveClass(/is-complete/);
  await page.getByRole('button', { name: 'Continue learning' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1.2 Scope & cleanup.');
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
});

test('keyboard line inspection, guide dialog, and invalid routes behave safely', async ({ page }) => {
  await page.goto('/#/unknown/missing/999');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1.1 Stack & heap.');
  await expect(page.locator('.code-line.is-current')).toContainText('println!');
  await page.locator('main').focus();
  await page.keyboard.press('r');
  await expect(page.locator('.code-line.is-current')).toContainText('let count');
  await page.locator('main').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/\/stack-and-heap\/string\/2$/);
  const inspectMessage = page.getByRole('button', { name: /^Inspect line 3:/ });
  await inspectMessage.focus();
  await page.keyboard.press('Enter');
  await expect(inspectMessage).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Inspect line 4:/ }).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.code-line.is-current')).toContainText('println!');
  await expect(page.locator('.terminal-ready')).toBeVisible();
  await page.getByRole('button', { name: 'The approach' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('mobile navigation and lesson content fit the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open course navigation' }).click();
  await page.getByRole('link', { name: '2.2 Move vs. copy', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2.2 Move vs. copy.');
  await expect(page.getByRole('button', { name: 'Open course navigation' })).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.compiler-error')).toContainText('E0382');
});

test('chapter folders collapse and show lesson completion counts', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('rust-first-principles:completed:v1', '["stack-and-heap"]'));
  await page.goto('/');
  const memoryChapter = page.getByRole('button', { name: '1. Memory 1/2' });
  await expect(memoryChapter).toHaveAttribute('aria-expanded', 'true');
  await memoryChapter.click();
  await expect(page.getByRole('link', { name: '1.1 Stack & heap', exact: true })).not.toBeVisible();
  await memoryChapter.click();
  await expect(page.getByRole('link', { name: '1.1 Stack & heap', exact: true })).toBeVisible();
});

test('malformed saved progress does not prevent learning', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('rust-first-principles:completed:v1', '{invalid'));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1.1 Stack & heap.');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('desktop keeps four separate panels inside the viewport', async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/#/borrowing/shared/3');
    await page.getByRole('tab', { name: 'Explore the code' }).click();
    const code = page.getByRole('region', { name: 'Rust code example' });
    const terminal = page.getByRole('region', { name: 'Example terminal' });
    const layout = page.getByRole('region', { name: 'Memory visualization' });
    const explanation = page.getByRole('region', { name: 'Explanation pointers' });
    await expect(code.locator('.output-terminal')).toHaveCount(0);
    const boxes = await Promise.all([code, terminal, layout, explanation].map((panel) => panel.boundingBox()));
    for (const box of boxes) {
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThan(130);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
    }
    expect(boxes[0]!.y).toBeCloseTo(boxes[2]!.y, 0);
    expect(boxes[1]!.y).toBeCloseTo(boxes[3]!.y, 0);
    expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.height + 5);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
    const diagramText = await page.locator('.svg-variable').first().evaluate((element) => {
      const scale = (element as SVGGraphicsElement).getScreenCTM()!.a;
      return parseFloat(getComputedStyle(element).fontSize) * scale;
    });
    const codeText = await page.locator('.code-content').evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(diagramText).toBeLessThanOrEqual(codeText + 1);
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.program-output')).toHaveText('hello hello\nhello');
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
    await page.getByRole('button', { name: 'Why this exists' }).click();
    await expect(page.getByRole('dialog', { name: 'Why borrowing?' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('tab', { name: 'Check your understanding' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
    for (const example of [{ path: 'move-and-copy/function/3', panel: '.code-area', heading: '2.2 Move vs. copy.' }, { path: 'stack-and-heap/string/3', panel: '.explanation-body', heading: '1.1 Stack & heap.' }]) {
      await page.goto(`/#/${example.path}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(example.heading);
      await expect(page.locator(example.panel)).toBeVisible();
      const sizes = await page.locator(example.panel).evaluate((element) => ({ height: element.clientHeight, content: element.scrollHeight }));
      expect(sizes.content).toBeLessThanOrEqual(sizes.height + 1);
    }
  }
});

test('lesson numbers carry through navigation and panels, with a portfolio link and no time estimate', async ({ page }) => {
  await page.goto('/#/bindings-and-mutability/mutable/2');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('2.1 Bindings & mutability.');
  await expect(page.locator('.breadcrumb')).toHaveText('2. Ownership2.1 Bindings & mutability');
  await expect(page.getByRole('link', { name: '2.1 Bindings & mutability', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#explore-panel .pane-location')).toHaveCount(4);
  for (const location of await page.locator('#explore-panel .pane-location').allTextContents()) expect(location).toBe('2.1');
  await expect(page.getByRole('link', { name: 'My portfolio', exact: true })).toHaveAttribute('href', 'https://deep033.dev/');
  await expect(page.getByText(/^\d+ min$/)).toHaveCount(0);
  await page.getByRole('tab', { name: 'Check your understanding' }).click();
  await expect(page.locator('.question-panel .pane-location')).toHaveText('2.1');
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1440, height: 900 }]) {
  test(`all questions and immediate feedback fit without scrolling at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const lesson of lessons) {
      await page.goto(`/#/${lesson.id}/${lesson.scenarios[0].id}/1`);
      await page.getByRole('tab', { name: 'Check your understanding' }).click();
      for (let index = 0; index < lesson.questions.length; index++) {
        const question = lesson.questions[index];
        await page.getByRole('tab', { name: `Question ${index + 1}`, exact: true }).click();
        await expect(page.locator('fieldset')).toHaveCount(1);
        for (let option = 0; option < question.options.length; option++) {
          await page.getByRole('radio').nth(option).check();
          await expect(page.locator('.answer-explanation')).toHaveText(question.feedback[option]);
          await expect(page.locator('.quiz-feedback')).toHaveClass(option === question.answer ? /correct/ : /wrong/);
          for (const panel of ['.quiz-section', '.question-body', '.feedback-body']) {
            const size = await page.locator(panel).evaluate((element) => ({ height: element.clientHeight, content: element.scrollHeight, width: element.clientWidth, contentWidth: element.scrollWidth }));
            expect(size.content, `${lesson.id}, question ${index + 1}, ${panel}`).toBeLessThanOrEqual(size.height + 1);
            expect(size.contentWidth).toBeLessThanOrEqual(size.width + 1);
          }
          expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
        }
      }
    }
  });
}

test('external links are grouped in the header and teaching copy lives in The approach', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tab-caption')).toHaveCount(0);
  await expect(page.locator('aside a[target="_blank"]')).toHaveCount(0);
  expect(await page.locator('a[target="_blank"]').evaluateAll((links) => links.every((link) => !!link.closest('.site-header')))).toBe(true);
  await expect(page.getByRole('navigation', { name: 'External links' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Companion Rust playground', exact: true })).toHaveAttribute('href', 'https://github.com/amardeep033/Rust-Playground');
  await expect(page.getByRole('link', { name: 'My portfolio', exact: true })).toHaveAttribute('href', 'https://deep033.dev/');
  await expect(page.getByRole('link', { name: 'The Rust Book', exact: true })).toHaveAttribute('href', lessons[0].resource.href);
  await expect(page.locator('.header-links details, .header-links summary')).toHaveCount(0);
  for (const width of [1440, 1280, 1024, 800, 620, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    for (const link of await page.getByRole('navigation', { name: 'External links' }).getByRole('link').all()) {
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(box!.y + box!.height).toBeLessThanOrEqual((await page.locator('.site-header').boundingBox())!.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: 'The approach' }).click();
  const approach = page.getByRole('dialog', { name: 'Understand before you memorize.' });
  await expect(approach.getByText('This is not a Rust syntax course.', { exact: true })).toBeVisible();
  await expect(approach).toContainText('It assumes you already know programming and focuses on why Rust’s core ideas exist, how they work, and what happens under the hood.');
});

test('code inspection replaces the timeline and example completion survives reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.step-controls, .step-timeline')).toHaveCount(0);
  await expect(page.getByText('IN THIS EXAMPLE', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /^Inspect line 4:/ }).click();
  await expect(page.getByRole('tab', { name: /A String in memory/ })).toHaveClass(/is-complete/);
  await page.getByRole('tab', { name: /Just a number/ }).click();
  await page.reload();
  await expect(page.getByRole('tab', { name: /A String in memory/ })).toHaveClass(/is-complete/);
});

test('dark mode preserves the workspace, persists, and stays visible in the header', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark mode', exact: true });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const panelBrightness = () => page.locator('.code-pane, .output-terminal, .memory-pane, .explanation-pane').evaluateAll((panels) => panels.map((panel) => {
    const [red, green, blue] = getComputedStyle(panel).backgroundColor.match(/\d+/g)!.map(Number);
    return (red * .2126 + green * .7152 + blue * .0722) / 255;
  }));
  for (const brightness of await panelBrightness()) expect(brightness).toBeGreaterThan(.9);
  await page.getByRole('button', { name: /^Inspect line 3:/ }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  const diagramColors = () => page.locator('.memory-node rect, .memory-node text').evaluateAll((elements) => elements.map((element) => getComputedStyle(element).fill));
  const materialColors = await diagramColors();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const brightness of await panelBrightness()) expect(brightness).toBeLessThan(.25);
  expect(await diagramColors()).toEqual(materialColors);
  await expect(page.locator('.program-output')).toHaveText('42: hello');
  await expect(page.locator('.code-line.is-current')).toContainText('let message');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#1d2022');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('tab', { name: 'Check your understanding' }).click();
  const checkReadingContrast = async () => {
    const ratios = await page.locator('.question legend, .quiz-option > span:nth-of-type(2), .answer-explanation, .answer-rule p, .chosen-answer p, .feedback-status h2').evaluateAll((elements) => {
      const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number);
      const luminance = (channels: number[]) => channels.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
      }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      return elements.map((element) => {
        let surface: Element | null = element;
        let background = [0, 0, 0, 0];
        while (surface && background[3] === 0) {
          background = rgb(getComputedStyle(surface).backgroundColor);
          surface = surface.parentElement;
        }
        const foregroundLight = luminance(rgb(getComputedStyle(element).color));
        const backgroundLight = luminance(background);
        return (Math.max(foregroundLight, backgroundLight) + .05) / (Math.min(foregroundLight, backgroundLight) + .05);
      });
    });
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(7);
    await expect(page.locator('.question legend')).toHaveCSS('font-weight', '700');
    await expect(page.locator('.answer-explanation strong').first()).toBeVisible();
  };
  await page.getByRole('radio').nth(0).check();
  await expect(page.locator('.quiz-feedback .pane-heading')).toContainText('Why this is wrong');
  await checkReadingContrast();
  await page.getByRole('radio').nth(1).check();
  await expect(page.locator('.quiz-feedback .pane-heading')).toContainText('Why this is correct');
  await checkReadingContrast();
  for (const width of [1440, 1280, 1024, 800, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(toggle).toBeVisible();
    const box = (await toggle.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual((await page.locator('.site-header').boundingBox())!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await checkReadingContrast();
  await page.getByRole('radio').nth(0).check();
  await checkReadingContrast();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('theme defaults to the system preference until the learner chooses a mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Dark mode', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark mode', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f8f5ef');
});
