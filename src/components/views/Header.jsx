import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import './css/Header.css';

import { dashboards } from '../../config.json';


const links = dashboards.map(dashboard => [`/dashboard/${dashboard.key}`, dashboard.menuTitle, `nav-${dashboard.key}`]);

// index.html shows a copy of this until React renders: keep shellHtml in
// scripts/indexHtmlPlugin.mjs in step. Not NavLink, whose class attribute the
// copy would have to match.
export default () => {
    const { key, pathname } = useLocation();
    const menuButton = useRef(null);
    // The menu stays open only on the page it was opened on, so following any
    // of its links closes it, even the current page's. It's forgotten after
    // that, or going Back to the page would open it again.
    const [menuOpenAt, setMenuOpenAt] = useState(null);
    if (menuOpenAt !== null && menuOpenAt !== key) setMenuOpenAt(null);
    const menuOpen = menuOpenAt === key;

    useEffect(() => {
        if (!menuOpen) return undefined;
        const closeOnEscape = keyEvent => {
            if (keyEvent.key === 'Escape') {
                setMenuOpenAt(null);
                menuButton.current.focus();
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => document.removeEventListener('keydown', closeOnEscape);
    }, [menuOpen]);

    // The open menu covers the page, so focus that leaves the header for it
    // closes the menu. Not when focus goes nowhere, as when a tap on the
    // menu's blank space takes it from a link, or the window loses focus.
    const closeOnFocusOut = focusEvent => {
        const to = focusEvent.relatedTarget;
        if (menuOpen && to && !focusEvent.currentTarget.contains(to)) setMenuOpenAt(null);
    };

    return (
        <header id="main-header" onBlur={closeOnFocusOut}>
            <h1><Link to="/">Firefox Public Data Report</Link></h1>
            <button
                type="button"
                className="menu-button"
                aria-expanded={menuOpen}
                aria-controls="main-navigation"
                ref={menuButton}
                onClick={() => setMenuOpenAt(menuOpen ? null : key)}
            ><span className="visually-hidden">Menu</span></button>
            <nav id="main-navigation">
                <ul>
                    {links.map(([to, text, className]) => (
                        <li key={to} className={className}>
                            <Link to={to} data-label={text} aria-current={pathname === to ? 'page' : undefined}>{text}</Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
    );
};
