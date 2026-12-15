import { readFileSync } from 'node:fs';
import { join } from 'node:path';


const html = readFileSync(join(__dirname, '../../../public/usage-behavior.html'), 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

it('/dashboard/usage-behavior sends visitors to User Activity, and keeps out of search results', () => {
    const attribute = (selector, attributeName) => page.querySelector(selector)?.getAttribute(attributeName);

    expect(attribute('meta[http-equiv="refresh"]', 'content')).toBe('0; url=/dashboard/user-activity');
    expect(attribute('meta[name="robots"]', 'content')).toBe('noindex');
    expect(attribute('a', 'href')).toBe('/dashboard/user-activity');
    // The deploy workflow's site check looks for this text.
    expect(html).toContain('http-equiv="refresh" content="0; url=/dashboard/user-activity"');
});

// A copy stays in the bucket even if the file leaves the repository, so it
// mustn't depend on anything that changes with the site.
it('/dashboard/usage-behavior\'s page loads and styles nothing', () => {
    expect(page.querySelectorAll('link, style, script, img, [style], [class]')).toHaveLength(0);
});
