import { Link, useLocation } from 'react-router';

import './css/Header.css';

import { dashboards } from '../../config.json';


const links = [
    ...dashboards.map(dashboard => [`/dashboard/${dashboard.key}`, dashboard.menuTitle]),
    ['/contact', 'Contact'],
];

// index.html shows a copy of this until React renders: keep shellHtml in
// scripts/indexHtmlPlugin.mjs in step. Not NavLink, whose class attribute the
// copy would have to match.
export default () => {
    const { pathname } = useLocation();
    return (
        <header id="main-header">
            <h1><Link to="/">Firefox Public Data Report</Link></h1>
            <nav id="main-navigation">
                <ul>
                    {links.map(([to, text]) => (
                        <li key={to}>
                            <Link to={to} data-label={text} aria-current={pathname === to ? 'page' : undefined}>{text}</Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
    );
};
