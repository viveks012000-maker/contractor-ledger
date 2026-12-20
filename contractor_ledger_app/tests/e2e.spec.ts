import { test, expect, type Page } from '@playwright/test';
import { CALCULATORS } from '../src/lib/calculators';

async function waitForInteractiveIslands(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('astro-island[client="load"]'))
      .every(island => !island.hasAttribute('ssr'))
  );
}

async function gotoInteractiveRoute(
  page: Page,
  route: string,
  options?: Parameters<Page['goto']>[1],
): Promise<Awaited<ReturnType<Page['goto']>>> {
  const response = await page.goto(route, options);
  await waitForInteractiveIslands(page);
  return response;
}

async function reloadInteractivePage(page: Page): Promise<void> {
  await page.reload();
  await waitForInteractiveIslands(page);
}
test.describe('Contractor Ledger End-to-End Suite', () => {
  test('Calculator controls stay unavailable until their React island is hydrated', async ({ page }) => {
    let releaseModules: (() => void) | undefined;
    const moduleGate = new Promise<void>(resolve => {
      releaseModules = resolve;
    });
    await page.route('**/_astro/*.js', async route => {
      await moduleGate;
      await route.continue();
    });
    await page.goto('/calculators/job-pricing/', { waitUntil: 'domcontentloaded' });
    const calculator = page.locator('#job-labor').locator('xpath=ancestor::astro-island[1]');
    await expect(calculator).toHaveAttribute('aria-busy', 'true');
    await expect(calculator).toHaveAttribute('inert', '');
    releaseModules?.();
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('astro-island[client="load"]'))
        .every(island => !island.hasAttribute('ssr'))
    );
    await expect(calculator).not.toHaveAttribute('inert');
    await expect(calculator).not.toHaveAttribute('aria-busy');
    await page.locator('#job-labor').fill('1000');
    await expect(page.getByText('$2,133.33', { exact: true }).first()).toBeVisible();
  });
  test('Homepage explains its contractor audience and makes calculator selection the primary action', async ({ page }) => {
    await gotoInteractiveRoute(page, '/');
    await expect(page).toHaveTitle(/Contractor Ledger/);

    const heroHeading = page.locator('h1');
    await expect(heroHeading).toContainText('Know your costs. Price the job.');
    await expect(heroHeading).toBeInViewport();
    await expect(page.getByText('Free estimating tools for U.S. contractors')).toBeVisible();
    const homePreviewLaborInput = page.locator('.home-hero #job-labor');
    if ((page.viewportSize()?.width ?? 0) < 1024) await expect(homePreviewLaborInput).toBeHidden();
    else await expect(homePreviewLaborInput).toBeVisible();
    const chooseCalculator = page.getByRole('link', { name: 'Choose a Calculator' });
    await expect(chooseCalculator).toHaveAttribute('href', '#core-calculators');
    await expect(chooseCalculator).toBeInViewport();
    await chooseCalculator.click();

    const toolsHeading = page.locator('h2:has-text("Calculators for everyday estimating")');
    await expect(toolsHeading).toBeVisible();
    await expect(page.locator('#core-calculators')).toBeInViewport();

    const calculators = [
      ['/calculators/job-pricing/', 'Job Pricing'],
      ['/calculators/labor-cost/', 'Labor Cost'],
      ['/calculators/profit-margin/', 'Profit Margin'],
      ['/calculators/break-even/', 'Break-Even'],
      ['/calculators/material-markup/', 'Material Markup'],
      ['/calculators/project-estimate/', 'Project Estimate'],
    ] as const;
    for (const [href, title] of calculators) {
      const card = page.locator(`#core-calculators a[href="${href}"]`);
      await expect(card.locator('h3')).toHaveText(title);
      await expect(card.locator('p')).not.toBeEmpty();
      await expect(card.getByText('Open Calculator')).toBeVisible();
    }
    await page.locator('#core-calculators a[href="/calculators/job-pricing/"]').click();
    await expect(page).toHaveURL('/calculators/job-pricing/');
    await expect(page.locator('h1')).toHaveText('Job Pricing Calculator');
    await expect(page.locator('.result-panel').getByText('$1,600.00').first()).toBeVisible();
  });

  test('Job Pricing Calculator interactive workflow and live calculation', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/job-pricing/');
    await expect(page.locator('h1')).toContainText('Job Pricing Calculator');

    // Default sample values: Labor 600, Materials 450, Other 150, Margin 25% -> $1,600.00
    await expect(page.locator('text=$1,600.00').first()).toBeVisible();
    await expect(page.locator('text=$400.00').first()).toBeVisible();

    // Change labor to 1000
    const laborInput = page.locator('#job-labor');
    await laborInput.fill('1000');

    // Total cost = 1000 + 450 + 150 = 1600. With 25% margin -> 1600 / 0.75 = $2,133.33
    await expect(page.locator('text=$2,133.33').first()).toBeVisible();
  });

  test('Labor Cost Calculator loaded hourly rate calculation', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/labor-cost/');
    await expect(page.locator('h1')).toContainText('Labor Cost & Burden Calculator');

    // Prompt test case: 1 worker, 10 hrs, $30 wage, 20% burden -> $360.00 total, $36.00/hr
    await expect(page.locator('text=$360.00').first()).toBeVisible();
    await expect(page.locator('text=$36.00').first()).toBeVisible();

    // Add 2 overtime hours
    const otInput = page.locator('#labor-ot-hours');
    await otInput.fill('2');

    // 10*30 = 300 reg + 2*30*1.5 = 90 OT = 390 gross. 390 * 1.2 = $468.00 total
    await expect(page.locator('text=$468.00').first()).toBeVisible();
  });

  test('Profit Margin Calculator Mode A and Mode B', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/profit-margin/');
    await expect(page.locator('h1')).toContainText('Profit Margin vs. Markup Calculator');

    // Mode A: Cost $100, Selling Price $125 -> Profit $25, Margin 20%, Markup 25%
    await expect(page.locator('text=$25.00').first()).toBeVisible();
    await expect(page.locator('text=20.0%').first()).toBeVisible();
    await expect(page.locator('text=25.0%').first()).toBeVisible();

    // Switch to Mode B
    await page.click('button:has-text("Mode B: Calculate Required Price")');
    // Default Mode B: Cost $1200, Margin 25% -> Required Price $1600.00
    await expect(page.locator('text=$1,600.00').first()).toBeVisible();
  });

  test('Profit Margin conversion matrix renders correct engine-derived values for every row', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/profit-margin/');

    const matrix = page.getByRole('region', { name: 'Margin to markup conversion matrix' });
    const matrixBounds = await matrix.evaluate(region => ({ client: region.clientWidth, scroll: region.scrollWidth }));
    expect(matrixBounds.scroll).toBeLessThanOrEqual(matrixBounds.client + 1);
    const rows = matrix.locator('tbody tr');
    await expect(rows).toHaveCount(6);
    const actualRows = await Promise.all((await rows.all()).map(async row =>
      (await row.locator('td').allTextContents()).map(text => text.trim()).join(' ')
    ));
    expect(actualRows).toEqual([
      '10.00% 11.11% $1,111.11 $111.11',
      '15.00% 17.65% $1,176.47 $176.47',
      '20.00% 25.00% $1,250.00 $250.00',
      '25.00% 33.33% $1,333.33 $333.33',
      '30.00% 42.86% $1,428.57 $428.57',
      '40.00% 66.67% $1,666.67 $666.67',
    ]);
  });

  test('Financial formula copy uses division and makes percentage conversion explicit', async ({ page }) => {
    const checks = [
      {
        route: '/calculators/profit-margin/',
        expected: [
          'Profit Margin: (Profit ÷ Selling Price) × 100',
          'Markup: (Profit ÷ Total Cost) × 100',
          'Required Price: Cost ÷ (1 − Target Margin % ÷ 100)',
        ],
      },
      {
        route: '/calculators/job-pricing/',
        expected: [
          'Overhead % ÷ 100',
          'Total Estimated Cost ÷ (1 − Target Margin % ÷ 100)',
          'Actual Margin = ($400 ÷ $1,600) × 100 = 25.0%',
          'Markup on Cost = ($400 ÷ $1,200) × 100 = 33.3%',
        ],
      },
      {
        route: '/calculators/material-markup/',
        expected: [
          'Waste Allowance % ÷ 100',
          'Markup % ÷ 100',
          'Resulting Profit Margin (%) = (Markup Amount ÷ Selling Price) × 100',
          'Resulting Profit Margin = ($25.00 ÷ $125.00) × 100 = 20.0%',
        ],
      },
      {
        route: '/calculators/project-estimate/',
        expected: [
          'OH % ÷ 100',
          'Target Margin % ÷ 100',
          '($2,161.05 ÷ $7,661.92) × 100 = 28.2% on total cost',
        ],
      },
      {
        route: '/methodology/',
        expected: [
          'Target Margin % ÷ 100',
          'Actual Gross Margin (%) = (Gross Profit ÷ Selling Price) × 100',
          'Waste Allowance % ÷ 100',
          'Markup % ÷ 100',
        ],
      },
    ];

    for (const check of checks) {
      await gotoInteractiveRoute(page, check.route);
      const mainText = await page.locator('main').innerText();
      for (const formula of check.expected) expect(mainText).toContain(formula);
      expect(mainText).not.toContain('Profit + Selling Price');
      expect(mainText).not.toContain('Profit + Total Cost');
      if (check.route === '/calculators/profit-margin/') {
        await expect(page.getByRole('heading', { name: 'How Margin and Markup Work' })).toHaveCount(1);
        await expect(page.getByText('The Margin vs. Markup Mathematical Law')).toHaveCount(0);
      }
    }
  });

  test('Break-Even Calculator rate computation', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/break-even/');
    await expect(page.locator('h1')).toContainText('Break-Even Rate Calculator');

    // Fixed $5000, 100 hrs, $20/hr variable -> $70.00/hr, $7,000.00/mo
    await expect(page.locator('text=$70.00').first()).toBeVisible();
    await expect(page.locator('text=$7,000.00').first()).toBeVisible();
  });

  test('Material Markup Calculator waste and markup calculation', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/material-markup/');
    await expect(page.locator('h1')).toContainText('Material Markup & Waste Calculator');

    // Qty 1, Cost $100, Waste 0%, Markup 25% -> $125.00
    await expect(page.locator('text=$125.00').first()).toBeVisible();
    await expect(page.locator('text=20.0%').first()).toBeVisible();
  });

  test('Project Estimate Calculator line items and totals', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/project-estimate/');
    await expect(page.locator('h1')).toContainText('Project Estimate & Itemized Bid Ledger');

    // Prompt test case baseline: Direct $6,841.00, OH $820.92, Margin 22% -> $9,822.97
    await expect(page.locator('text=$9,822.97').first()).toBeVisible();
    await expect(page.locator('text=$2,161.05').first()).toBeVisible();
  });

  test('Project Estimate rejects numeric values outside field limits without desynchronizing totals', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/project-estimate/');

    const quantity = page.getByRole('spinbutton', { name: 'Framing & structural rough-in carpentry quantity' });
    const unitCost = page.getByRole('spinbutton', { name: 'Framing & structural rough-in carpentry unit cost' });
    const overhead = page.locator('#estimate-overhead');
    const margin = page.locator('#estimate-margin');

    await quantity.fill('-1');
    await expect(quantity).toHaveValue('44');
    await unitCost.fill('-1');
    await expect(unitCost).toHaveValue('70');
    await overhead.fill('101');
    await expect(overhead).toHaveValue('12');
    await margin.fill('100');
    await expect(margin).toHaveValue('22');

    await expect(page.locator('.result-panel').getByText('$9,822.97').first()).toBeVisible();
  });

  test('Cost Settings Modal opens, saves, and closes cleanly', async ({ page }) => {
    await gotoInteractiveRoute(page, '/');

    // Click Cost Settings in header
    await page.click('#open-settings-header-btn');

    // Modal appears
    await expect(page.locator('#settings-modal-title')).toBeVisible();

    // Close modal
    await page.click('button[aria-label="Close settings"]');
    await expect(page.locator('#settings-modal-title')).not.toBeVisible();
  });

  test('Cost Settings dialog keeps keyboard focus inside, fits the viewport, and restores focus', async ({ page }) => {
    await gotoInteractiveRoute(page, '/');
    const trigger = page.locator('#open-settings-header-btn');
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: 'Contractor Cost Settings' });
    await expect(dialog).toBeVisible();
    const first = page.locator('#settings-close');
    const last = page.getByRole('button', { name: 'Save Defaults' });
    await expect(first).toBeFocused();

    const dialogBox = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(dialogBox).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.y + dialogBox!.height).toBeLessThanOrEqual(viewport!.height + 1);
    const saveBox = await last.boundingBox();
    expect(saveBox).not.toBeNull();
    expect(saveBox!.y).toBeGreaterThanOrEqual(dialogBox!.y);
    expect(saveBox!.y + saveBox!.height).toBeLessThanOrEqual(dialogBox!.y + dialogBox!.height + 1);

    await page.keyboard.press('Shift+Tab');
    await expect(last).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });

  test('Mobile navigation opens, closes with Escape, and returns focus to its trigger', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 1024, 'Mobile navigation is replaced by the desktop navigation at 1024px.');
    await gotoInteractiveRoute(page, '/calculators/project-estimate/');

    const trigger = page.locator('#mobile-menu-toggle');
    const navigation = page.locator('#mobile-navigation');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(navigation).toBeVisible();
    await expect(navigation.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(navigation.locator('a[href^="/calculators/"]')).toHaveCount(6);
    await expect(navigation.locator('a[href^="/#cat-"]')).toHaveCount(12);
    await expect(navigation.getByRole('link', { name: 'Project Estimate' })).toHaveAttribute('aria-current', 'page');
    const lastLink = navigation.getByRole('link', { name: 'Contact' });
    if ((page.viewportSize()?.height ?? 0) < 600) {
      const navigationBounds = await navigation.evaluate(element => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
      }));
      expect(navigationBounds.scrollHeight).toBeGreaterThan(navigationBounds.clientHeight);
      await lastLink.scrollIntoViewIfNeeded();
      await expect(lastLink).toBeInViewport();
      await navigation.evaluate(element => { element.scrollTop = 0; });
    }
    await page.keyboard.press('Tab');
    await expect(navigation.getByRole('link', { name: 'Home' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/');
    await expect(navigation).toBeHidden();

    await gotoInteractiveRoute(page, '/calculators/project-estimate/');
    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await navigation.getByRole('link', { name: 'Material Markup' }).click();
    await expect(page).toHaveURL('/calculators/material-markup/');
    await expect(navigation).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('Saved shared defaults persist and can be explicitly applied, including zero values', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/labor-cost/');
    await expect(page.locator('#labor-wage')).toHaveValue('30');
    await expect(page.locator('#labor-burden')).toHaveValue('20');

    await page.locator('#open-settings-header-btn').click();
    await page.locator('#settings-labor-rate').fill('85');
    await page.locator('#settings-burden').fill('0');
    await page.locator('#settings-overhead').fill('0');
    await page.locator('#settings-margin').fill('0');
    await page.getByRole('button', { name: 'Save Defaults' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Saving defaults alone does not overwrite the current job's entered values.
    await expect(page.locator('#labor-wage')).toHaveValue('30');
    await expect(page.locator('#labor-burden')).toHaveValue('20');
    await reloadInteractivePage(page);
    await expect(page.locator('#labor-wage')).toHaveValue('30');
    const applyLaborDefaults = page.getByRole('button', { name: 'Apply Shared Settings' });
    await expect.poll(async () => {
      await applyLaborDefaults.click();
      return page.locator('#labor-wage').inputValue();
    }).toBe('85');
    await expect(page.locator('#labor-burden')).toHaveValue('0');

    await gotoInteractiveRoute(page, '/calculators/job-pricing/');
    const jobLabor = page.locator('#job-labor');
    const jobMargin = page.locator('#job-margin');
    const jobOverhead = page.locator('#job-overhead-pct');
    const applyJobDefaults = page.getByRole('button', { name: 'Apply Shared Settings' });
    // Retry this idempotent action until the calculator's visible state confirms it is interactive.
    await expect.poll(async () => {
      await applyJobDefaults.click();
      return jobMargin.inputValue();
    }).toBe('0');
    await page.getByRole('button', { name: 'Reset Example' }).click();
    await expect(jobMargin).toHaveValue('25');
    await jobLabor.fill('777');
    await expect(jobLabor).toHaveValue('777');
    await expect(page.getByText('$1,836.00', { exact: true }).first()).toBeVisible();
    await applyJobDefaults.click();
    await expect(jobLabor).toHaveValue('777');
    await expect(jobMargin).toHaveValue('0');
    await expect(jobOverhead).toHaveValue('0');
  });

  test('Very large currency input is rejected visibly instead of producing a zero result', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/job-pricing/');
    await page.locator('#job-labor').fill('1e308');
    await expect(page.locator('#job-labor')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Enter a finite value within the supported range.')).toBeVisible();
    await expect(page.getByText('$1,600.00', { exact: true }).first()).toBeVisible();
  });

  test('Large valid job prices stay inside the result panel at every viewport size', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/job-pricing/');
    await page.locator('#job-labor').fill('60098766574743');

    const resultPanel = page.locator('.result-panel').first();
    const sellingPrice = resultPanel.locator('[aria-live="polite"]');
    await expect(sellingPrice).toHaveText('$80,131,688,767,124.00');

    const geometry = await sellingPrice.evaluate(element => {
      const panel = element.closest('.result-panel');
      if (!panel) throw new Error('Result panel not found');
      const textRange = document.createRange();
      textRange.selectNodeContents(element);
      const textRight = Math.max(...Array.from(textRange.getClientRects(), rect => rect.right));
      const panelRect = panel.getBoundingClientRect();
      const style = getComputedStyle(panel);
      const innerRight = panelRect.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
      return { textRight, innerRight };
    });
    expect(geometry.textRight).toBeLessThanOrEqual(geometry.innerRight + 1);

    const panelOverflow = await resultPanel.evaluate(panel => [...panel.querySelectorAll('*')]
      .filter(element => element.scrollWidth > element.clientWidth + 1)
      .map(element => element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 80) ?? ''));
    expect(panelOverflow).toEqual([]);

    const comparisonOverflow = await page.locator('.scenario-comparison-card').evaluate(card => [...card.querySelectorAll('*')]
      .filter(element => element.scrollWidth > element.clientWidth + 1)
      .map(element => element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 80) ?? ''));
    expect(comparisonOverflow).toEqual([]);
  });

  test('Scenario comparison accepts target margins above 65 percent up to 99 percent', async ({ page }) => {
    await gotoInteractiveRoute(page, '/calculators/job-pricing/');
    const lower = page.locator('#scenario-margin-lower');
    const margin = page.locator('#scenario-margin-target');
    const higher = page.locator('#scenario-margin-higher');
    await expect(margin).toHaveAttribute('max', '99');

    await lower.fill('10');
    await expect(lower).toHaveValue('10');
    await expect(margin).toHaveValue('25');
    await expect(higher).toHaveValue('35');

    await margin.fill('80');
    await expect(margin).toHaveValue('80');
    await expect(lower).toHaveValue('10');
    await expect(higher).toHaveValue('90');

    await higher.fill('95');
    await expect(higher).toHaveValue('95');
    await expect(margin).toHaveValue('80');
    await expect(page.getByText('80.0%', { exact: true }).first()).toBeVisible();
  });

  test('404 Page renders correctly for unknown route', async ({ page }) => {
    const response = await gotoInteractiveRoute(page, '/non-existent-page/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('Ledger Entry Not Found');
    await expect(page.locator('a:has-text("Return to Homepage")')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  });

  test('Contact page uses a configured email link or accurately explains that no address is configured', async ({ page }) => {
    await gotoInteractiveRoute(page, '/contact/');
    await expect(page.locator('h1')).toContainText('Contact Contractor Ledger');
    if (process.env.PUBLIC_CONTACT_EMAIL?.trim()) {
      const email = process.env.PUBLIC_CONTACT_EMAIL.trim();
      await expect(page.getByRole('link', { name: `Email ${email}` })).toHaveAttribute('href', `mailto:${email}`);
    } else {
      await expect(page.getByText('No contact email is set for this site.')).toBeVisible();
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    }
    await expect(page.locator('form')).toHaveCount(0);
  });

  test('Sitemap, robots, and indexable route metadata match the configured public origin', async ({ page, request }) => {
    const publicOrigin = new URL(process.env.PUBLIC_SITE_URL!).origin;
    const routes = [
      '/',
      ...CALCULATORS.map(c => c.href),
      '/methodology/', '/about/', '/contact/', '/privacy/', '/terms/',
    ];

    const sitemapResponse = await request.get('/sitemap.xml');
    expect(sitemapResponse.ok()).toBe(true);
    const sitemap = await sitemapResponse.text();
    expect((sitemap.match(/<loc>/g) ?? []).length).toBe(routes.length);
    expect(sitemap).not.toContain('/404');

    const robotsResponse = await request.get('/robots.txt');
    expect(robotsResponse.ok()).toBe(true);
    const robots = await robotsResponse.text();
    expect(robots).toContain(`Sitemap: ${publicOrigin}/sitemap.xml`);

    const labelByRoute = Object.fromEntries(CALCULATORS.map(c => [c.href, c.breadcrumbLabel]));
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const route of routes) {
      await gotoInteractiveRoute(page, route);
      await expect(page.locator('h1')).toHaveCount(1);
      const title = await page.title();
      expect(title.trim().length).toBeGreaterThan(10);
      expect(titles.has(title), `duplicate title on ${route}: ${title}`).toBe(false);
      titles.add(title);
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      expect(description?.trim().length ?? 0).toBeGreaterThan(50);
      expect(description?.length ?? 0).toBeLessThan(200);
      expect(descriptions.has(description!), `duplicate description on ${route}`).toBe(false);
      descriptions.add(description!);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${publicOrigin}${route}`);

      const schema = page.locator('script[type="application/ld+json"]');
      if (route === '/') {
        await expect(schema).toHaveCount(1);
        const structuredData = JSON.parse((await schema.textContent()) ?? '{}');
        const graph = structuredData['@graph'] as Array<Record<string, unknown>>;
        expect(graph.map(node => node['@type'])).toEqual(['Organization', 'WebSite']);
        expect(graph[0]).toMatchObject({
          name: 'Contractor Ledger',
          url: `${publicOrigin}/`,
          logo: `${publicOrigin}/contractor-ledger-growth-logo.png`,
        });
        expect(graph[1]).toMatchObject({
          name: 'Contractor Ledger',
          url: `${publicOrigin}/`,
          publisher: { '@id': `${publicOrigin}/#organization` },
        });
        const logoResponse = await request.get('/contractor-ledger-growth-logo.png');
        expect(logoResponse.ok(), 'Organization logo should be publicly fetchable').toBe(true);
        expect(logoResponse.headers()['content-type']).toContain('image/png');
      } else if (route.startsWith('/calculators/')) {
        await expect(schema).toHaveCount(1);
        const structuredData = JSON.parse((await schema.textContent()) ?? '{}');
        const label = labelByRoute[route];
        expect(structuredData).toMatchObject({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
        });
        expect(structuredData.itemListElement).toEqual([
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${publicOrigin}/` },
          { '@type': 'ListItem', position: 2, name: 'Calculators', item: `${publicOrigin}/#core-calculators` },
          { '@type': 'ListItem', position: 3, name: label, item: `${publicOrigin}${route}` },
        ]);
      } else await expect(schema).toHaveCount(0);

      const faviconLinks = page.locator('link[rel="icon"][type="image/png"]');
      await expect(faviconLinks).toHaveCount(3);
      for (const href of await faviconLinks.evaluateAll(elements => elements.map(element => (element as HTMLLinkElement).href))) {
        const faviconResponse = await request.get(href);
        expect(faviconResponse.ok(), `favicon should load: ${href}`).toBe(true);
        expect(faviconResponse.headers()['content-type']).toContain('image/png');
      }
    }
  });

  test('Calculator pages link to relevant sibling tools with crawlable HTML anchors', async ({ request }) => {
    const relatedLinks: Record<string, string[]> = {
      '/calculators/job-pricing/': ['/calculators/labor-cost/', '/calculators/profit-margin/'],
      '/calculators/labor-cost/': ['/calculators/job-pricing/', '/calculators/project-estimate/'],
      '/calculators/profit-margin/': ['/calculators/job-pricing/', '/calculators/material-markup/'],
      '/calculators/break-even/': ['/calculators/job-pricing/'],
      '/calculators/material-markup/': ['/calculators/project-estimate/'],
      '/calculators/project-estimate/': ['/calculators/job-pricing/', '/calculators/labor-cost/', '/calculators/material-markup/'],
    };

    for (const [route, destinations] of Object.entries(relatedLinks)) {
      const response = await request.get(route);
      expect(response.status(), `${route} should be directly accessible`).toBe(200);
      const html = await response.text();
      for (const destination of destinations) {
        expect(html, `${route} should expose a crawlable link to ${destination}`).toContain(`href="${destination}"`);
      }
    }

    for (const calc of CALCULATORS) {
      const response = await request.get(calc.href);
      expect(response.status(), `${calc.href} should return 200`).toBe(200);
      const html = await response.text();
      expect(html).toContain('Related');
    }
  });

  test('All published pages fit the active viewport without horizontal overflow', async ({ page }) => {
    const routes = [
      '/',
      ...CALCULATORS.map(c => c.href),
      '/methodology/', '/about/', '/contact/', '/privacy/', '/terms/', '/non-existent-page',
    ];
    for (const route of routes) {
      await gotoInteractiveRoute(page, route === '/non-existent-page' ? '/non-existent-page/' : route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `${route} overflows at ${page.viewportSize()?.width}px`).toBe(false);
    }
  });

  test('Homepage displays exactly 100 unique calculators across 12 categories and supports filtering and search', async ({ page }) => {
    await gotoInteractiveRoute(page, '/');
    await expect(page.locator('#core-calculators a[data-calc-card="true"]')).toHaveCount(100);

    // Filter by Electrical & Energy
    await page.getByRole('button', { name: 'Electrical & Energy (5)' }).click();
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(5);

    // Filter by EV Charging
    await page.getByRole('button', { name: 'EV Charging (10)' }).click();
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(10);

    // Filter by keyword search
    await page.getByRole('button', { name: 'All (100)' }).click();
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(100);
    const search = page.locator('#calculator-directory-search');
    await search.fill('retainage');
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(2);
    await expect(page.locator('#core-calculators a[href="/calculators/construction-retainage/"]')).toBeVisible();
    await expect(page.locator('#core-calculators a[href="/calculators/contractor-payment-schedule/"]')).toBeVisible();

    await search.fill('holdback');
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(1);
    await expect(page.locator('#core-calculators a[href="/calculators/construction-retainage/"]')).toBeVisible();

    await search.fill('no-such-tool-xyz');
    await expect(page.locator('#calculator-empty-state')).toBeVisible();
    await page.locator('#calculator-clear-filter').click();
    await expect(page.locator('#core-calculators a[data-calc-card="true"]:visible')).toHaveCount(100);
  });

  test('New construction, trade, financial, and electrical calculators hydrate, compute, reset, and transfer cleanly', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    // Deck Material -> change length -> verify update -> reset -> transfer to Job Pricing
    await gotoInteractiveRoute(page, '/calculators/deck-material-cost/');
    await expect(page.locator('.result-panel').getByText('$4,400.00').first()).toBeVisible();
    await page.locator('#deck-length').fill('20');
    await expect(page.locator('.result-panel').getByText('240 sq ft').first()).toBeVisible();
    await page.getByRole('button', { name: 'Reset Example' }).click();
    await expect(page.locator('.result-panel').getByText('$4,400.00').first()).toBeVisible();

    await page.getByRole('button', { name: 'Send to Job Pricing' }).click();
    await waitForInteractiveIslands(page);
    await expect(page).toHaveURL('/calculators/job-pricing/?import=1');
    await expect(page.getByText('Imported direct costs from')).toBeVisible();
    await expect(page.locator('#job-labor')).toHaveValue('1200');
    await page.getByRole('button', { name: 'Clear & Restore Example' }).click();
    await expect(page.locator('#job-labor')).toHaveValue('600');

    // Concrete Calculator
    await gotoInteractiveRoute(page, '/calculators/concrete-quantity-cost/');
    await expect(page.locator('.result-panel').getByText('4.07').first()).toBeVisible();

    // Electrical Panel Load Check + safety warning visibility
    await gotoInteractiveRoute(page, '/calculators/electrical-panel-load/');
    await expect(page.getByText('Preliminary Educational Estimate — Not NEC-Certified or Permit-Ready')).toBeVisible();
    await expect(page.locator('.result-panel').getByText('142.1').first()).toBeVisible();

    // Backup Battery Runtime + medical safety callout visibility
    await gotoInteractiveRoute(page, '/calculators/backup-battery-runtime/');
    await expect(page.getByText('Critical Medical Equipment & Life-Safety Limitations')).toBeVisible();
    await page.getByRole('button', { name: 'Add Medical Load (0W Prompt)' }).click();
    await expect(page.getByText('Medical Load Warning:')).toBeVisible();

    // Heat Pump Payback (checks Section 25C legislative notice)
    await gotoInteractiveRoute(page, '/calculators/heat-pump-induction-payback/');
    await expect(page.getByText('December 31, 2025').first()).toBeVisible();

    // Generator Surge Sizing (checks CPSC 20-ft & backfeeding notice)
    await gotoInteractiveRoute(page, '/calculators/generator-surge-sizing/');
    await expect(page.getByText('at least 20 feet away').first()).toBeVisible();

    // Off-Grid Wire/Battery (checks NEC Table 8 and ampacity warning)
    await gotoInteractiveRoute(page, '/calculators/off-grid-wire-battery/');
    await expect(page.getByText('Ampacity Check Required:')).toBeVisible();

    // Change Order deductive check
    await gotoInteractiveRoute(page, '/calculators/construction-change-order/');
    await page.locator('#co-labor').fill('0');
    await page.locator('#co-mat').fill('0');
    await page.locator('#co-equip').fill('0');
    await page.locator('#co-sub').fill('0');
    await expect(page.locator('.result-panel').getByText('-$600.00').first()).toBeVisible();

    // Payment Schedule over-allocation warning
    await gotoInteractiveRoute(page, '/calculators/contractor-payment-schedule/');
    await page.locator('#ps-dep-pct').fill('90');
    await expect(page.locator('.result-panel').getByRole('alert')).toContainText('exceed the remaining available contract balance');

    expect(pageErrors).toEqual([]);
  });

  test('All 8 required desktop, tablet, and mobile viewport widths render without horizontal overflow on key routes', async ({ page }) => {
    const requiredWidths = [320, 360, 375, 390, 428, 768, 1024, 1440];
    const sampleRoutes = [
      '/',
      '/calculators/deck-material-cost/',
      '/calculators/construction-cash-flow/',
      '/calculators/electrical-panel-load/',
      '/calculators/off-grid-wire-battery/',
    ];

    for (const width of requiredWidths) {
      await page.setViewportSize({ width, height: 800 });
      for (const route of sampleRoutes) {
        await gotoInteractiveRoute(page, route, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `${route} overflows at ${width}px`).toBe(false);
      }
    }
  });

  test('Preserved Search Console verification static endpoints remain accessible', async ({ request }) => {
    for (const path of ['/google6f7ba9cd7518f381.html', '/googled83f8fb98f4d4f5d.html']) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
    }
  });

  test('Inactive advertising markers stay hidden and reserve no layout space', async ({ page }) => {
    for (const route of ['/', '/about/', '/methodology/', '/calculators/job-pricing/']) {
      await gotoInteractiveRoute(page, route);
      await expect(page.locator('[data-ad-status="active"]')).toHaveCount(0);
      await expect(page.locator('ins.adsbygoogle, script[src*="adsbygoogle"]')).toHaveCount(0);
      const markers = page.locator('[data-ad-container]');
      for (let index = 0; index < await markers.count(); index += 1) {
        await expect(markers.nth(index)).toHaveAttribute('data-ad-status', 'pending-approval');
        expect(await markers.nth(index).evaluate(element => getComputedStyle(element).display)).toBe('none');
      }
    }
  });

  test('Supporting pages load with accurate content and headings', async ({ page }) => {
    await gotoInteractiveRoute(page, '/methodology/');
    await expect(page.locator('h1')).toContainText('Calculation Methods & Assumptions');

    await gotoInteractiveRoute(page, '/about/');
    await expect(page.locator('h1')).toContainText('About Contractor Ledger');

    await gotoInteractiveRoute(page, '/privacy/');
    await expect(page.locator('h1')).toContainText('Privacy Policy');

    await gotoInteractiveRoute(page, '/terms/');
    await expect(page.locator('h1')).toContainText('Terms of Service');
  });

  test('Remaining 16 new calculators hydrate, recalculate on input, validate safely, and reset cleanly', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', err => pageErrors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const cases: Array<{ route: string; inputId: string; newValue: string }> = [
      { route: '/calculators/pressure-washing-pricing/', inputId: '#pw-area', newValue: '4000' },
      { route: '/calculators/painting-estimate/', inputId: '#paint-len', newValue: '30' },
      { route: '/calculators/handyman-hourly-rate/', inputId: '#hm-owner-pay', newValue: '95000' },
      { route: '/calculators/roofing-estimate/', inputId: '#roof-footprint', newValue: '2500' },
      { route: '/calculators/fence-material-cost/', inputId: '#fence-spacing', newValue: '6' },
      { route: '/calculators/lawn-mowing-pricing/', inputId: '#lawn-area', newValue: '22000' },
      { route: '/calculators/contractor-overhead/', inputId: '#oh-billable-hrs', newValue: '1800' },
      { route: '/calculators/drywall-material-cost/', inputId: '#dw-wall', newValue: '2400' },
      { route: '/calculators/flooring-installation-cost/', inputId: '#fl-cov-box', newValue: '30' },
      { route: '/calculators/house-cleaning-pricing/', inputId: '#hc-area', newValue: '3200' },
      { route: '/calculators/construction-retainage/', inputId: '#ret-orig', newValue: '150000' },
      { route: '/calculators/estimated-vs-actual-job-cost/', inputId: '#eva-est-rev', newValue: '20000' },
      { route: '/calculators/equipment-rental-vs-purchase/', inputId: '#eq-price', newValue: '60000' },
      { route: '/calculators/construction-cash-flow/', inputId: '#cf-start', newValue: '40000' },
      { route: '/calculators/service-call-trip-charge/', inputId: '#sc-miles', newValue: '40' },
      { route: '/calculators/hvac-flat-rate-pricing/', inputId: '#hvac-hrs', newValue: '4' },
    ];

    for (const item of cases) {
      await gotoInteractiveRoute(page, item.route);
      const panel = page.locator('.result-panel').first();
      await expect(panel).toBeVisible();
      const initialText = (await panel.innerText()).trim();
      expect(initialText).not.toMatch(/\bNaN\b|\bInfinity\b|\bundefined\b/);

      const input = page.locator(item.inputId);
      await input.fill(item.newValue);
      const updatedText = (await panel.innerText()).trim();
      expect(updatedText, `${item.route} should recalculate when ${item.inputId} changes`).not.toBe(initialText);
      expect(updatedText).not.toMatch(/\bNaN\b|\bInfinity\b|\bundefined\b/);

      // Reject extreme invalid input gracefully without NaN/Infinity
      await input.fill('1e308');
      const invalidStateText = (await panel.innerText()).trim();
      expect(invalidStateText).not.toMatch(/\bNaN\b|\bInfinity\b|\bundefined\b/);

      await page.getByRole('button', { name: 'Reset Example' }).click();
      const resetText = (await panel.innerText()).trim();
      expect(resetText, `${item.route} Reset Example should restore initial calculation`).toBe(initialText);
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('All 37 published routes have zero console errors, valid labels, keyboard focusability, and zero broken internal links', async ({ page, request }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', err => pageErrors.push(`${page.url()}: ${err.message}`));
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });

    const routes = [
      '/',
      ...CALCULATORS.map(c => c.href),
      '/methodology/',
      '/about/',
      '/contact/',
      '/privacy/',
      '/terms/',
    ];

    const discoveredInternalPaths = new Set<string>();

    for (const route of routes) {
      await gotoInteractiveRoute(page, route);

      // Collect internal links and verify headings + accessible form control names + no positive tabindex
      const audit = await page.evaluate(() => {
        const hrefs = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]'))
          .map(a => a.getAttribute('href') || '')
          .filter(h => h.startsWith('/') && !h.startsWith('//'));

        const badControls: string[] = [];
        for (const el of Array.from(document.querySelectorAll<HTMLElement>('input, select, textarea'))) {
          if (el instanceof HTMLInputElement && el.type === 'hidden') continue;
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const ariaLabel = el.getAttribute('aria-label')?.trim() || '';
          const ariaLabelledBy = el.getAttribute('aria-labelledby')?.trim() || '';
          const id = el.getAttribute('id');
          const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent?.trim()) : false;
          const hasWrappingLabel = Boolean(el.closest('label')?.textContent?.trim());
          if (!ariaLabel && !ariaLabelledBy && !hasForLabel && !hasWrappingLabel) {
            badControls.push(`${el.tagName.toLowerCase()}#${id || el.getAttribute('name') || 'unnamed'}`);
          }
        }

        const positiveTabindex = Array.from(document.querySelectorAll<HTMLElement>('[tabindex]'))
          .filter(el => Number(el.getAttribute('tabindex')) > 0)
          .length;

        const unnamedButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
          .filter(btn => {
            const style = getComputedStyle(btn);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const text = btn.textContent?.trim() || '';
            const label = btn.getAttribute('aria-label')?.trim() || btn.getAttribute('title')?.trim() || '';
            return !text && !label;
          })
          .length;

        const h1Count = document.querySelectorAll('h1').length;

        return { hrefs, badControls, positiveTabindex, unnamedButtons, h1Count };
      });

      for (const href of audit.hrefs) {
        const pathOnly = href.split('#')[0].split('?')[0] || '/';
        discoveredInternalPaths.add(pathOnly);
      }

      expect(audit.h1Count, `${route} should have exactly 1 <h1>`).toBe(1);
      expect(audit.badControls, `${route} unlabeled controls: ${audit.badControls.join(', ')}`).toEqual([]);
      expect(audit.positiveTabindex, `${route} positive tabindex count`).toBe(0);
      expect(audit.unnamedButtons, `${route} unnamed visible buttons`).toBe(0);

      if (route.startsWith('/calculators/')) {
        const layoutPos = await page.evaluate(() => {
          const resultCol = document.querySelector('.calculator-workspace .result-panel')?.parentElement;
          const inputsCol = document.querySelector('.calculator-workspace .order-2');
          if (!resultCol || !inputsCol) return null;
          const rRect = resultCol.getBoundingClientRect();
          const iRect = inputsCol.getBoundingClientRect();
          return {
            width: window.innerWidth,
            resultTop: rRect.top,
            inputsTop: iRect.top,
            resultLeft: rRect.left,
            inputsLeft: iRect.left,
          };
        });
        expect(layoutPos, `${route} should render result and input grid columns`).not.toBeNull();
        if (layoutPos!.width < 1024) {
          expect(layoutPos!.resultTop, `${route} result panel should appear above inputs on mobile/tablet`).toBeLessThan(layoutPos!.inputsTop);
        } else {
          expect(layoutPos!.resultLeft, `${route} result panel should sit beside inputs on desktop`).toBeGreaterThan(layoutPos!.inputsLeft);
          expect(Math.abs(layoutPos!.resultTop - layoutPos!.inputsTop), `${route} result panel should align at the top on desktop`).toBeLessThanOrEqual(4);
        }
      }
    }

    // Verify every discovered internal link returns HTTP 200
    for (const internalPath of discoveredInternalPaths) {
      const response = await request.get(internalPath);
      expect(response.status(), `Broken internal link: ${internalPath}`).toBe(200);
    }

    // Keyboard tab navigation sanity check on a new calculator route
    await gotoInteractiveRoute(page, '/calculators/electrical-panel-load/');
    await page.keyboard.press('Tab');
    const firstFocusedTag = await page.evaluate(() => document.activeElement?.textContent?.trim() || '');
    expect(firstFocusedTag).toContain('Skip to main content');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
