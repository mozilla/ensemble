import React from 'react';
import withFetch from '../../lib/withFetch';
import { dashboardIndexUrl } from '../../lib/utils';

import Spinner from '../views/Spinner';
import ErrorComponent from '../views/Error';
import Dashboard from '../views/Dashboard';


class DashboardContainer extends React.Component {
    constructor(props) {
        super(props);
        this.state = { activeRegion: null };
    }

    _onRegionChange = e => {
        if (!e.target) return;

        const region = e.target.value;
        sessionStorage.setItem('preferredRegion', region);

        // For browsers that don't support sessionStorage. Changing state also
        // triggers a re-render which we need.
        this.setState({ activeRegion: region });
    };

    render() {
        const dataFetch = this.props.dataFetch;

        if (dataFetch.pending) {
            return <Spinner label="Loading dashboard" />;
        } else if (dataFetch.rejected) {
            if (dataFetch.reason && dataFetch.reason.message) {
                // eslint-disable-next-line no-console
                console.error(dataFetch.reason.message);
            }

            return (
                <ErrorComponent
                    pageHeading
                    id="dashboard-fetch-error"
                    title="Error fetching dashboard"
                />
            );
        } else if (dataFetch.fulfilled) {
            let activeRegion;
            if (dataFetch.value.categories.length > 1) {
                activeRegion = sessionStorage.getItem('preferredRegion') ||
                               this.state.activeRegion ||
                               dataFetch.value.defaultCategory ||
                               dataFetch.value.categories[0];
            } else {
                activeRegion = dataFetch.value.categories[0];
            }

            // config.json can hide a metric that the transposer still
            // publishes. A section with nothing left in it goes too.
            const hiddenMetrics = this.props.hiddenMetrics || [];
            const isShown = slug => !hiddenMetrics.includes(slug);
            const sections = dataFetch.value.sections && dataFetch.value.sections
                .map(section => ({ ...section, metrics: section.metrics.filter(isShown) }))
                .filter(section => section.metrics.length > 0);
            const metrics = dataFetch.value.metrics && dataFetch.value.metrics.filter(isShown);
            const summaryMetrics = dataFetch.value.summaryMetrics && dataFetch.value.summaryMetrics.filter(isShown);

            return (
                <Dashboard
                    title={dataFetch.value.title}
                    description={dataFetch.value.description}
                    metaDescription={dataFetch.value.metaDescription}
                    sections={sections}
                    dates={dataFetch.value.dates}
                    metrics={metrics}
                    summaryMetrics={summaryMetrics}
                    regions={dataFetch.value.categories}
                    activeRegion={activeRegion}
                    dashboardSource={this.props.source}
                    onRegionChange={this._onRegionChange}
                />
            );
        }
    }
}

export default withFetch(props => dashboardIndexUrl(props.source))(DashboardContainer);
