const { test, expect } = require('../fixtureData');
const { linkWorks } = require('../utils');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('Page <title> is correct', async ({ page }) => {
    // Wait for the homepage to load before checking the title. This test
    // would technically pass without this line because Home.jsx uses the
    // same <title> as the static index.html, but it wouldn't be a proper
    // test - it would pass even if Home.jsx wrongly changed the <title> to
    // something else.
    await expect(page.locator('#introduction')).toBeVisible();

    await expect(page).toHaveTitle('Firefox Public Data Report');
});

test('The "proceed button" appears', async ({ page }) => {
    await expect(page.locator('.next-button')).toBeVisible();
});

test('The "proceed button" text is correct', async ({ page }) => {
    await expect(page.locator('.next-button')).toHaveText('Proceed to User Activity');
});

test('The "proceed button" works', async ({ page }) => {
    await expect(page.locator('.next-button')).toBeVisible();
    await linkWorks(page, '.next-button a');
});

test('Each section opens with the dashboards\' heading and rule', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const headings = page.locator('#introduction section > h2');
    await expect(headings).toHaveText(['Purpose', 'Content', 'Methodology']);

    for (const heading of await headings.all()) {
        await expect(heading).toHaveCSS('font-size', '32px');
        await expect(heading).toHaveCSS('border-bottom', '2px solid rgb(232, 232, 232)');
        await expect(heading).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
});

// Home is loaded lazily, and evaluateAll doesn't wait for it.
async function cardsShown(page) {
    await expect(page.locator('.purpose-cards li')).toHaveCount(2);
    await expect(page.locator('.dashboard-cards li')).toHaveCount(3);
}

const dashboardCards = [
    { name: 'User Activity', path: '/dashboard/user-activity' },
    { name: 'Usage Behavior', path: '/dashboard/usage-behavior' },
    { name: 'Hardware Across the Web', path: '/dashboard/hardware' },
];

test('Each dashboard card is a link to its dashboard, named by its title, that works from anywhere on the card', async ({ page }) => {
    const links = page.locator('.dashboard-cards').getByRole('link');
    await expect(links).toHaveText(dashboardCards.map(card => card.name));

    for (const [index, card] of dashboardCards.entries()) {
        await expect(links.nth(index)).toHaveAttribute('href', card.path);

        // The link's ::after covers the sentence, so a click there is a click
        // on the link.
        const sentence = page.locator('.dashboard-cards li').nth(index).locator('p');
        await sentence.scrollIntoViewIfNeeded();
        const box = await sentence.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page).toHaveURL(card.path);
        await page.goBack();
    }
});

test('Tab stops once on each dashboard card, and the focus ring goes round the card', async ({ page }) => {
    const links = page.locator('.dashboard-cards').getByRole('link');
    // Nothing before the cards can take focus, so Tab from the heading goes
    // to the first card.
    await page.locator('#content .striped').click();

    for (const link of await links.all()) {
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        const ring = await link.evaluate(el => getComputedStyle(el, '::after').outlineStyle);
        expect(ring).toBe('solid');
    }

    await page.keyboard.press('Tab');
    await expect(page.locator('#methodology a').first()).toBeFocused();
});

test('A dashboard card turns light purple while it is hovered or has focus', async ({ page }) => {
    const grey = 'rgb(239, 239, 241)';
    const purple = 'rgb(241, 231, 248)';
    const card = page.locator('.dashboard-cards li').first();
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveCSS('background-color', grey);

    // Over the sentence, which the link's ::after covers, not the title.
    const sentence = await card.locator('p').boundingBox();
    await page.mouse.move(sentence.x + sentence.width / 2, sentence.y + sentence.height / 2);
    await expect(card).toHaveCSS('background-color', purple);
    await page.mouse.move(0, 0);
    await expect(card).toHaveCSS('background-color', grey);

    await page.locator('#content .striped').click();
    await page.keyboard.press('Tab');
    await expect(card).toHaveCSS('background-color', purple);
    await expect(page.locator('.purpose-cards li').first()).toHaveCSS('background-color', grey);
});

test('The cards are in rows on a wide screen and in one column on a phone', async ({ page }) => {
    const boxes = selector => page.locator(selector).evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));

    await page.setViewportSize({ width: 1280, height: 900 });
    await cardsShown(page);
    const purpose = await boxes('.purpose-cards li');
    expect(purpose[1].top).toBe(purpose[0].top);
    expect(purpose[1].left).toBeGreaterThan(purpose[0].right);

    const dashboards = await boxes('.dashboard-cards li');
    for (const card of dashboards.slice(1)) {
        expect(card.top).toBe(dashboards[0].top);
        expect(card.height).toBe(dashboards[0].height);
    }

    await page.setViewportSize({ width: 375, height: 800 });
    for (const list of ['.purpose-cards', '.dashboard-cards']) {
        const column = await page.locator(list).boundingBox();
        const cards = await boxes(`${list} li`);
        for (const [index, card] of cards.entries()) {
            expect(card.width).toBeCloseTo(column.width, 1);
            if (index > 0) expect(card.top).toBeGreaterThan(cards[index - 1].bottom);
        }
    }
});

// In a build, Vite inlines the SVG as a data: URL, and the name is still
// there in the id Figma gave its group.
test('Each purpose card opens with the globe', async ({ page }) => {
    await cardsShown(page);
    const icons = await page.locator('.purpose-cards li').evaluateAll(els => els.map(el => getComputedStyle(el, '::before').backgroundImage));
    for (const icon of icons) {
        expect(icon).toContain('globe-24');
    }
});
