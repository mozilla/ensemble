import { readFileSync } from 'node:fs';
import { join } from 'node:path';


const html = readFileSync(join(__dirname, '../../../public/contact.html'), 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

it('/contact sends visitors to the home page, and keeps out of search results', () => {
    const attribute = (selector, attributeName) => page.querySelector(selector)?.getAttribute(attributeName);

    expect(attribute('meta[http-equiv="refresh"]', 'content')).toBe('0; url=/');
    expect(attribute('meta[name="robots"]', 'content')).toBe('noindex');
    expect(attribute('a', 'href')).toBe('/');
    // The deploy workflow's site check looks for this text.
    expect(html).toContain('http-equiv="refresh" content="0; url=/"');
});

// A copy stays in the bucket even if the file leaves the repository, so it
// mustn't depend on anything that changes with the site.
it('/contact\'s page loads and styles nothing', () => {
    expect(page.querySelectorAll('link, style, script, img, [style], [class]')).toHaveLength(0);
});
