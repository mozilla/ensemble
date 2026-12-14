const { expect } = require('@playwright/test');

const { readFixture, readDashboardFixture } = require('./fixtureData');


// External links aren't checked: third-party bot walls, outages, and rate
// limits made them fail for reasons unrelated to this repository's code.
// Loading a URL the React app manages itself doesn't return a 404 - it
// displays a "Not Found" message instead, so a booted app is confirmed via
// #application before checking #not-found is absent (otherwise a page that
// never booted at all would also lack #not-found and look like a pass).
async function loadsSuccessfully(page, url) {
    if (new URL(url).origin !== new URL(page.url()).origin) return;

    await page.goto(url);
    await expect(page.locator('#application'), `App booted for: ${url}`).toBeVisible();
    await expect(page.locator('#not-found'), `Loaded successfully: ${url}`).not.toBeVisible();
    await page.goBack();
}

async function linkWorks(page, selector) {
    const href = await page.locator(selector).evaluate(el => el.href);
    await loadsSuccessfully(page, href);
}

async function linksWork(page, selector) {
    const hrefs = await page.locator(selector).evaluateAll(els => els.map(el => el.href));

    for (const href of hrefs) {
        await loadsSuccessfully(page, href);
    }
}

// If a test assumes that a certain number of elements exist, but a different
// number of elements exist, fail the test and explain why.
async function flagForUpdate(page, selector, collectiveName, numExpectedElements) {
    const numActualElements = await page.locator(selector).count();

    if (numActualElements !== numExpectedElements) {
        const isAreExpected = numExpectedElements === 1 ? 'is' : 'are';
        const isAreActual = numActualElements === 1 ? 'is' : 'are';

        throw new Error(`This test needs to be updated. It assumes that there ${isAreExpected} ${numExpectedElements} ${collectiveName}, but there ${isAreActual} actually ${numActualElements}.`);
    }
}

async function metricTitleIsCorrect(page, selector, title) {
    await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator(selector)).toHaveText(title);
}

// Selecting a region triggers a refetch of every visible metric for the new
// region, but MetricOverviewContainer withholds its re-render until each
// fetch resolves (see its shouldComponentUpdate) - there's no DOM signal to
// wait on, only the underlying network requests.
async function changeRegionAndWaitForMetrics(page, index, numMetrics) {
    const region = await page.locator('#region-selector option').nth(index).getAttribute('value');

    let matched = 0;
    const metricsLoaded = page.waitForResponse(response => {
        if (response.ok() && response.url().includes(`/${region}/`)) {
            matched += 1;
        }
        return matched >= numMetrics;
    });

    await page.selectOption('#region-selector', { index });
    await metricsLoaded;
}

// How the app shows a percentage (prettifyNumber plus the unit): floats get
// exactly three decimal places, integers none.
function formatPercent(value) {
    return Number.isInteger(value)
        ? `${value.toLocaleString('en-US')}%`
        : `${value.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`;
}

// A request that waits until the test lets it through, so the test can look
// at the page while it is still loading. Returns the function that lets it
// through.
async function holdRequests(page, matcher, handler = route => route.fallback()) {
    let release;
    const released = new Promise(resolve => {
        release = resolve;
    });
    await page.route(matcher, async route => {
        await released;
        await handler(route);
    });
    return release;
}

// WCAG's contrast ratio between two computed colours, rgb() or rgba() strings.
// Alpha is ignored: pass colours that are opaque.
function contrastRatio(colorA, colorB) {
    const luminance = color => {
        const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map(channel => {
            const value = Number(channel) / 255;
            return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
        });
        return .2126 * r + .7152 * g + .0722 * b;
    };
    const [lighter, darker] = [luminance(colorA), luminance(colorB)].sort((x, y) => y - x);
    return (lighter + .05) / (darker + .05);
}

// An icon drawn as a mask is painted in its background colour. Measures that
// against the nearest opaque background behind it: the element's own, for a
// pseudo-element, or else its ancestors'. An icon with no paint scores 0.
async function paintContrast(locator, property, pseudo = null) {
    const painted = color => color !== 'transparent' && color !== 'none' && !/rgba\(.*, 0\)$/.test(color);
    const { paint, behind } = await locator.evaluate((element, [paintProperty, pseudoElement]) => {
        const opaque = color => color !== 'transparent' && !/rgba\(.*, 0\)$/.test(color);
        let node = pseudoElement ? element : element.parentElement;
        while (node && !opaque(getComputedStyle(node).backgroundColor)) {
            node = node.parentElement;
        }
        return {
            paint: getComputedStyle(element, pseudoElement)[paintProperty],
            behind: node ? getComputedStyle(node).backgroundColor : 'rgb(255, 255, 255)',
        };
    }, [property, pseudo]);
    return { paint, behind, ratio: painted(paint) ? contrastRatio(paint, behind) : 0 };
}

async function iconContrast(locator, pseudo = null) {
    return paintContrast(locator, 'backgroundColor', pseudo);
}

// Draws User Activity's first chart with eleven populations, one in each of
// the palette's colours.
async function routeElevenPopulations(page) {
    const dashboard = readDashboardFixture('user-activity');
    const slug = dashboard.metrics[0];
    const file = `user-activity/${dashboard.defaultCategory}/${slug}/index.json`;
    const metric = readFixture(file);
    const populations = Object.fromEntries([...Array(11).keys()].map(index => (
        [`Population ${index + 1}`, dashboard.dates.map((date, dateIndex) => ({ x: date, y: 100 * (index + 1) + (dateIndex % 2) * 50 }))]
    )));
    await page.route(
        url => decodeURIComponent(url.pathname).endsWith(`/${file}`),
        route => route.fulfill({ json: { ...metric, axes: {}, data: { populations } } })
    );
}

// Gives Hardware's first summary bar six segments, one in each of its colours.
async function routeSixSegments(page) {
    const dashboard = readDashboardFixture('hardware');
    const file = `hardware/default/${dashboard.summaryMetrics[0]}/index.json`;
    const metric = readFixture(file);
    const onActiveDate = value => [{ x: dashboard.dates[0], y: value }];
    const shares = [40, 20, 15, 10, 8, 7];
    await page.route(
        url => decodeURIComponent(url.pathname).endsWith(`/${file}`),
        route => route.fulfill({
            json: {
                ...metric,
                data: { populations: Object.fromEntries(shares.map((share, index) => [`Vendor ${index + 1}`, onActiveDate(share)])) },
            },
        })
    );
}

module.exports = {
    contrastRatio,
    iconContrast,
    paintContrast,
    routeElevenPopulations,
    routeSixSegments,
    holdRequests,
    formatPercent,
    linkWorks,
    linksWork,
    flagForUpdate,
    metricTitleIsCorrect,
    changeRegionAndWaitForMetrics,
};
