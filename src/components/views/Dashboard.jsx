import React, { useEffect, useRef, useState } from 'react';
import markdownIt from 'markdown-it';
import { Helmet } from 'react-helmet-async';

import DashboardSection from './DashboardSection';
import MetricOverviewCollection from './MetricOverviewCollection';
import SummaryMetricContainer from '../containers/SummaryMetricContainer';
import CustomizableDateContainer from '../containers/CustomizableDateContainer';
import StripedHeader from './StripedHeader';

import { bumpSort, getPageTitle } from '../../lib/utils';

import './css/Dashboard.css';
import './css/LabelledSelector.css';


// Marks the header once it sticks to the top of the window. The root margin
// moves the viewport's top edge down a pixel, so a stuck header is no longer
// wholly inside it; one cut off at the bottom of the window isn't stuck. Its
// own component, so that sticking doesn't render the whole dashboard again.
function DashboardHeader({ className, children }) {
    const header = useRef(null);
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top < 1);
        }, { rootMargin: '-1px 0px 0px 0px', threshold: 1 });
        observer.observe(header.current);
        return () => observer.disconnect();
    }, []);

    return <header ref={header} className={stuck ? `${className} stuck` : className}>{children}</header>;
}

export default props => {
    let maybeSummaryMetrics = null;
    if (props.summaryMetrics && props.summaryMetrics.length > 0) {
        const summaryMetricContainers = [];
        props.summaryMetrics.forEach(summaryMetricSlug => {
            summaryMetricContainers.push(
                <SummaryMetricContainer
                    key={summaryMetricSlug}
                    slug={summaryMetricSlug}
                    dashboardSource={props.dashboardSource}
                    activeRegion={props.activeRegion}
                />
            );
        });

        const titleComponent = <StripedHeader tag="h3" label="Summary" />;
        maybeSummaryMetrics = (
            <section id="summary-metrics">
                <CustomizableDateContainer
                    dates={props.dates}
                    titleComponent={titleComponent}
                >
                    {summaryMetricContainers}
                </CustomizableDateContainer>
            </section>
        );
    }

    // Empty without a description, since it holds the space the sticky header
    // gives up as it shrinks.
    let description = <div id="dashboard-description" />;
    let maybeMetaDescription = null;
    let maybeGraphDescription = null;

    if (props.description) {
        const multipleParagraphs = Array.isArray(props.description);
        const markdownParser = markdownIt('zero').enable(['emphasis']);

        if (multipleParagraphs) {
            description = (
                <div id="dashboard-description">
                    {props.description.map((paragraph, index) => (
                        <p key={index} dangerouslySetInnerHTML={
                            {__html: markdownParser.renderInline(paragraph)}
                        } />
                    ))}
                </div>
            );
        } else {
            description = (
                <p id="dashboard-description" dangerouslySetInnerHTML={
                    {__html: markdownParser.renderInline(props.description)}
                } />
            );
        }
    }

    if (props.metaDescription) {
        maybeMetaDescription = (
            <meta
                name="description"
                content={props.metaDescription}
            />
        );

        maybeGraphDescription = (
            <meta
                property="og:description"
                content={props.metaDescription}
            />
        );
    }

    let maybeRegion = null;
    const sortedRegions = bumpSort(props.regions, 'All');
    if (sortedRegions.length > 1) {
        maybeRegion = (
            <aside id="region">
                <div className="labelled-selector">
                    <label htmlFor="region-selector">Region</label>
                    <select id="region-selector" name="region" value={props.activeRegion} onChange={props.onRegionChange}>
                        {sortedRegions.map(regionName => (
                            <option key={regionName} value={regionName}>
                                {regionName}
                            </option>
                        ))}
                    </select>
                </div>
            </aside>
        );
    }

    let body = null;
    if (props.sections) {
        body = (
            <section id="dashboard-sections">
                {props.sections.map((s, index) => (
                    <DashboardSection
                        key={index}

                        sectionKey={s.key}
                        title={s.title}
                        metrics={s.metrics}
                        activeRegion={props.activeRegion}
                        dashboardSource={props.dashboardSource}
                    />
                ))}
            </section>
        );
    } else {
        body = (
            <MetricOverviewCollection
                metrics={props.metrics}
                activeRegion={props.activeRegion}
                dashboardSource={props.dashboardSource}
            />
        );
    }

    const pageTitle = getPageTitle(props.title);

    return (
        <React.Fragment>
            <Helmet>
                <title>{pageTitle}</title>
                <meta property="og:title" content={pageTitle} />
                {maybeGraphDescription}
                {maybeMetaDescription}
            </Helmet>
            <article id="dashboard">
                <DashboardHeader className={maybeRegion ? 'dashboard-header has-region' : 'dashboard-header'}>
                    <h2 id="dashboard-title" tabIndex={-1} data-page-heading>{props.title}</h2>
                    {maybeRegion}
                </DashboardHeader>
                {description}
                {maybeSummaryMetrics}
                <h3 id="metrics-heading" className="visually-hidden">Metrics</h3>
                {body}
            </article>
        </React.Fragment>
    );
};
