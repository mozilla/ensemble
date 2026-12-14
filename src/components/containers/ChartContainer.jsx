import React from 'react';
import memoizeOne from 'memoize-one';

import Chart from '../views/Chart';
import { mainContentWidth } from '../../lib/utils';


class ChartContainer extends React.Component {
    constructor(props) {
        super(props);

        this.minChartWidth = 264;
        this.maxChartHeight = 400;

        // Initial state, including the initial chart size. It will later be set
        // based on the width of the chart's panel in the page's content column.
        this.state = {
            chartWidth: 0,
            chartHeight: this.maxChartHeight,
            hoveredPopulation: null,
            focusedPopulation: null,
            hiddenPopulations: [],
        };
    }

    formatData(populations) {
        const data = [];
        const legend = [];

        // Sort population names by y value. The population with the highest y
        // value is first and the population with the lowest y value is last.
        const sortedPopulationNames = Object.keys(populations).sort((populationNameA, populationNameB) => {
            const aMaxY = Math.max(...populations[populationNameA].map(dp => dp.y));
            const bMaxY = Math.max(...populations[populationNameB].map(dp => dp.y));

            if (aMaxY > bMaxY) return -1;
            if (bMaxY > aMaxY) return 1;
            return 0;
        });

        sortedPopulationNames.forEach(populationName => {
            legend.push(populationName);

            // Don't show a data point if the y value is null. Active user
            // metrics (YAU, MAU, etc.) have null y values for most dates.
            const dataToShow = populations[populationName].filter(pd => pd.y !== null);

            data.push(dataToShow.map(pd => {
                return {
                    x: Date.parse(pd.x) ? new Date(pd.x) : pd.x,
                    y: pd.y,
                };
            }));
        });

        return { data, legend };
    }

    // Get the responsive chart size or set to minChartWidth and maxChartHeight.
    getChartSize() {
        const size = {width: this.minChartWidth, height: this.maxChartHeight};

        const columnWidth = mainContentWidth();
        if (columnWidth === null) {
            return size;
        }
        // Every chart sits in a panel with the same padding.
        const panel = document.querySelector('#application > main .chart-panel');
        const panelStyle = panel && window.getComputedStyle(panel);
        const panelPadding = panelStyle ? (parseFloat(panelStyle.paddingLeft) || 0) + (parseFloat(panelStyle.paddingRight) || 0) : 0;
        const parentWidth = columnWidth - panelPadding;

        // Never wider than its panel, which in a 320px window leaves less
        // than minChartWidth.
        if (parentWidth > 0) {
            size.width = parentWidth;

            // Square ratio charts for small screens.
            if (parentWidth <= this.maxChartHeight) {
                size.height = parentWidth;
            }
        }

        return size;
    }

    componentDidMount() {
        this._setChartSize();
        window.addEventListener('resize', this._onResize);
    }

    componentDidUpdate(previousProps) {
        // Another region's data can have different populations, so choices
        // made in the legend don't carry over.
        if (previousProps.data !== this.props.data) {
            this.setState({ hoveredPopulation: null, focusedPopulation: null, hiddenPopulations: [] });
        }
    }

    _onLegendHover = populationName => {
        this.setState({ hoveredPopulation: populationName });
    };

    _onLegendFocus = populationName => {
        this.setState({ focusedPopulation: populationName });
    };

    _onLegendToggle = populationName => {
        this.setState(({ hiddenPopulations }) => ({
            hiddenPopulations: hiddenPopulations.includes(populationName)
                ? hiddenPopulations.filter(hiddenName => hiddenName !== populationName)
                : [...hiddenPopulations, populationName],
        }));
    };

    // Hover and keyboard focus are tracked apart, so that ending one doesn't
    // cancel the other. The pointer wins while both are on the legend, and a
    // hidden population can't be highlighted.
    _highlightedPopulation() {
        const { hoveredPopulation, focusedPopulation, hiddenPopulations } = this.state;
        return [hoveredPopulation, focusedPopulation]
            .find(populationName => populationName && !hiddenPopulations.includes(populationName)) || null;
    }

    // Set the chart size state based on the real, rendered parent container.
    _setChartSize = () => {
        const {width, height} = this.getChartSize();

        if (width === this.state.chartWidth && height === this.state.chartHeight) {
            return;
        }

        this.setState({
            chartWidth: width,
            chartHeight: height,
        });
    };

    // Every redraw is expensive and a window drag fires dozens of resize
    // events, so only resize once the events stop.
    _onResize = () => {
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(this._setChartSize, 150);
    };

    componentWillUnmount() {
        window.removeEventListener('resize', this._onResize);
        clearTimeout(this.resizeTimeout);
    }

    memoizeFormattedData = memoizeOne(
        data => {
            return this.formatData(
                data.populations
            );
        }
    );

    memoizeShowLegend = memoizeOne(
        data => {
            return Object.keys(
                data.populations
            ).length > 1;
        }
    );

    memoizeMarkers = memoizeOne(
        annotations => {
            return annotations.map(annotationMeta => {
                // Rename "date" to "x", the property the chart's marks read.
                return {
                    x: new Date(annotationMeta.date),
                    label: annotationMeta.label,
                };
            });
        }
    );

    render() {
        // Don't render the chart until a proper width has been determined, so
        // that it isn't drawn once at a default width and again straight after
        // at the real one.
        if (!this.state.chartWidth) return null;

        const extraProps = {};

        const formattedData = this.memoizeFormattedData(this.props.data);
        const showLegend = this.memoizeShowLegend(this.props.data);

        let markers;
        if (this.props.annotations) {
            markers = this.memoizeMarkers(this.props.annotations);
        }

        if (markers) {
            extraProps.markers = markers;
        }

        return (
            <Chart
                {...this.props}
                data={formattedData.data}
                legend={formattedData.legend}
                showLegend={showLegend}
                width={this.state.chartWidth}
                height={this.state.chartHeight}
                numPopulations={this.props.numPopulations}
                highlightedPopulation={this._highlightedPopulation()}
                onLegendHover={this._onLegendHover}
                onLegendFocus={this._onLegendFocus}
                hiddenPopulations={this.state.hiddenPopulations}
                onLegendToggle={this._onLegendToggle}

                yUnit = {this.props.axes.y && this.props.axes.y.unit}
                xUnit = {this.props.axes.x && this.props.axes.x.unit}

                suggestedYMin = {this.props.axes.y && this.props.axes.y.suggestedMin}
                suggestedYMax = {this.props.axes.y && this.props.axes.y.suggestedMax}

                {...extraProps}
            />
        );
    }
}

export default ChartContainer;
