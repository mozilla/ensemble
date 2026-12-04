import config from '../src/config.json' with { type: 'json' };

// lazyLoad starts the route chunks as soon as the main script runs, so
// listing them in the HTML costs no extra bytes: it only lets them download
// alongside the main script instead of after it. Only the routes, and what
// they import: the chart code, which the dashboard imports lazily, would take
// bandwidth from the main script before anything needs it.
//
// Every tag is crossorigin because Vite loads the chunks and their
// stylesheets that way, and a preload whose mode doesn't match is fetched a
// second time.
export function preloadTags(bundle) {
    const files = Object.values(bundle);
    const entry = files.find(file => file.type === 'chunk' && file.isEntry);
    const chunks = new Set();
    const add = fileName => {
        if (fileName === entry.fileName || chunks.has(fileName)) return;
        chunks.add(fileName);
        bundle[fileName].imports.forEach(add);
    };
    entry.dynamicImports
        .filter(fileName => bundle[fileName].name !== 'measure')
        .forEach(add);

    const link = attrs => ({ tag: 'link', attrs: { ...attrs, crossorigin: true }, injectTo: 'head' });
    return [
        ...[...chunks].map(fileName => link({ rel: 'modulepreload', href: `/${fileName}` })),
        ...[...chunks].flatMap(fileName => [...(bundle[fileName].viteMetadata?.importedCss ?? [])])
            .filter((fileName, index, all) => all.indexOf(fileName) === index)
            .map(fileName => link({ rel: 'preload', as: 'style', href: `/${fileName}` })),
    ];
}

const escapeHtml = text => text.replace(/[&<>"]/g, character => `&#${character.charCodeAt(0)};`);

// A copy of the header and a placeholder main, so that the page has something
// to show before the scripts arrive. React replaces it with its own render. It has its own class rather than
// #application, whose presence tells the tests that React has rendered.
export function shellHtml(dashboards) {
    const links = [
        ...dashboards.map(({ key, menuTitle }) => [`/dashboard/${key}`, menuTitle, `nav-${key}`]),
        ['/contact', 'Contact', 'nav-contact'],
    ];
    const items = links.map(([href, text, className]) => (
        `<li class="${className}"><a data-label="${escapeHtml(text)}" href="${href}">${escapeHtml(text)}</a></li>`
    )).join('');
    // The menu button does nothing until React renders, which is soon: it is
    // here so that the header doesn't change shape when it does. Header.styl
    // hides it when scripts are off, and shows the links instead.
    return '<div class="app-shell">' +
        '<header id="main-header"><h1><a href="/">Firefox Public Data Report</a></h1>' +
        '<button type="button" class="menu-button" aria-expanded="false" aria-controls="main-navigation">' +
        '<span class="visually-hidden">Menu</span></button>' +
        `<nav id="main-navigation"><ul>${items}</ul></nav></header>` +
        '<main></main>' +
        '</div>';
}

const emptyRoot = '<div id="root"></div>';

// A build links its stylesheet from the head, so the shell waits for it. The
// development server adds styles with the scripts instead, so without these
// the shell would show unstyled until they ran. Hot reloading doesn't update
// them: a rule deleted while editing lasts until the page is reloaded.
const devShellStyles = ['Application', 'Header'].map(name => ({
    tag: 'link',
    attrs: { rel: 'stylesheet', href: `/src/components/views/css/${name}.css` },
    injectTo: 'head',
}));

export default function indexHtmlPlugin() {
    return {
        name: 'ensemble-index-html',
        transformIndexHtml: {
            // After Vite's own tags, so that the main script and stylesheet come
            // first, and so that the bundle is there to read.
            order: 'post',
            handler(html, { bundle, server }) {
                if (!html.includes(emptyRoot)) {
                    throw new Error(`index.html no longer contains ${emptyRoot}, where the page shell goes`);
                }
                return {
                    html: html.replace(emptyRoot, `<div id="root">${shellHtml(config.dashboards)}</div>`),
                    tags: bundle ? preloadTags(bundle) : server ? devShellStyles : [],
                };
            },
        },
    };
}
