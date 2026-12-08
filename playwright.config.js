const { defineConfig, devices } = require('@playwright/test');


module.exports = defineConfig({
    testDir: './tests/playwright/specs',
    fullyParallel: true,
    // Several regionSelector specs navigate many times in a single test
    // (once per dashboard, sometimes nested); the 30s default is too tight.
    timeout: 60000,
    // The dev server compiles each module on its first request (a documented
    // Vite dev-server characteristic), which can outrun the 5s default under
    // concurrent load.
    expect: {
        timeout: 10000,
    },
    // A first-time route visit against the dev server can occasionally be
    // slow enough to miss the expect timeout; one local retry absorbs
    // that without masking a genuinely broken assertion.
    retries: process.env.CI ? 2 : 1,
    // Uncapped local parallelism overloads the single shared dev server
    // enough to cause real navigation stalls, not just slow first loads.
    workers: process.env.CI ? 2 : 4,
    reporter: process.env.CI ? 'github' : 'line',
    use: {
        baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
        trace: 'on-first-retry',
    },
    // Only start a local dev server when targeting it - PLAYWRIGHT_BASE_URL
    // points at a remote site (e.g. stage/prod), which needs no local
    // toolchain or port 3000 at all.
    webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
        // npm start, not watch:app alone - a fresh checkout has no compiled
        // CSS yet (src/components/views/css/ is gitignored), and watch:app on
        // its own never runs the Stylus build that produces it.
        command: 'npm start',
        // For measure.spec.js; never really loaded, as recorded mode stubs it
        // and live-data signals Global Privacy Control. A reused `npm start`
        // server won't have it, so that spec fails against one.
        env: { VITE_PLAUSIBLE_SCRIPT_URL: 'https://pa.firefox.com/js/pa-test.js' },
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
    },
    // The Chromium projects port the coverage of the nightwatch.conf.js we
    // migrated from (`desiredCapabilities: { browserName: 'chrome' }` in both of
    // its environments); `firefox-bidi` adds Firefox on top of that.
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
            testIgnore: '**/jsDisabled.spec.js',
        },
        {
            name: 'chromium-no-js',
            use: { ...devices['Desktop Chrome'], javaScriptEnabled: false },
            testMatch: '**/jsDisabled.spec.js',
        },
        // The same specs as `chromium`, against the real data.firefox.com
        // instead of tests/playwright/fixtures/ (see fixtureData.js). CI runs
        // it as a separate, non-required check: upstream data changes weekly
        // and shouldn't block a merge. The fixtures/ specs are left out because
        // they read their expected values from the recording.
        {
            name: 'live-data',
            use: { ...devices['Desktop Chrome'], liveData: true },
            testIgnore: ['**/fixtures/**', '**/jsDisabled.spec.js'],
        },
        // Stock Firefox driven over WebDriver BiDi (not Playwright's patched
        // Juggler build), on the recorded data. Needs a system Firefox:
        // `playwright install` doesn't provide one for the moz-firefox channel.
        // It is looked up in the usual place (/Applications on macOS,
        // /snap/bin/firefox on Linux); FIREFOX_PATH overrides that, as CI does
        // with the release it installs. CI runs it as a separate, non-required
        // check.
        {
            name: 'firefox-bidi',
            use: {
                ...devices['Desktop Firefox'],
                channel: 'moz-firefox',
                launchOptions: { executablePath: process.env.FIREFOX_PATH || undefined },
            },
            testIgnore: '**/jsDisabled.spec.js',
        },
    ],
});
