import React from 'react';
import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';

import { prettifyNumber } from '../../lib/utils';

import './css/SummaryMetric.css';


/**
 * Based on Ali Almosawi's work for the original Firefox Hardware Report:
 * https://github.com/mozilla/firefox-hardware-report/blob/archive/static/js/main.js
 */
export default class extends React.Component {
    constructor(props) {
        super(props);

        this.ref = React.createRef();

        this.size = {
            width: 450,
            height: 90,
            xPaddingLeft: 0,
            xPaddingRight: 40,
            barYPosition: 15,
            barHeight: 22,
            maxWidth: 450,
        };

        this.colors = [
            '#2bacfb',
            '#f44d29',
            '#31d620',
            '#fd9213',
            '#fdb813',
            '#fdd413',
            '#fdf513',
            '#75cbff',
            '#454545',
            '#b4b4b4',
            '#f1f1f1',
        ];

        // Don't show arrows (since they'll be bigger than the bar) if they are
        // below this value threshold.
        this.arrowIgnoreThreshold = 4;

        this.parentNode = null;

        // The segment whose label and arrow show, kept so that a resize
        // redraw shows the one the reader chose.
        this.shownItemId = null;
    }

    shouldComponentUpdate(nextProps) {
        return nextProps.data !== this.props.data;
    }

    componentDidMount() {
        this.parentNode = this.ref.current.parentNode;
        this._setChartWidth();
        this._drawChart(this.props.data);
        window.addEventListener('resize', this._onResize);
    }

    componentDidUpdate() {
        // Segment ids follow the new data's order, so the choice doesn't
        // carry over to another date.
        this.shownItemId = null;

        // Clear the SVG before redrawing it
        this.svg.text('');
        this._drawChart(this.props.data);
    }

    componentWillUnmount() {
        window.removeEventListener('resize', this._onResize);
        clearTimeout(this.resizeTimeout);
    }

    // A window drag fires dozens of resize events, so only redraw once they
    // stop, and only if the bar's space changed width.
    _onResize = () => {
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(this._handleResize, 150);
    };

    _handleResize = () => {
        const previousWidth = this.size.width;
        this._setChartWidth();
        if (this.size.width === previousWidth) return;

        this.svg.text('');
        this._drawChart(this.props.data);
    };

    _setChartWidth() {
        if (!this.parentNode) {
            return;
        }

        if (this.parentNode.offsetWidth < this.size.maxWidth) {
            this.size.width = this.parentNode.offsetWidth;
        } else {
            this.size.width = this.size.maxWidth;
        }
    }

    _drawChart = data => {
        const showBarItem = item => {
            this.shownItemId = item.id;
            this.svg.selectAll('.bar-arrow').style('display', 'none');
            this.svg.selectAll('.bar-label').style('display', 'none');

            this.svg.select(`.bar-label_${item.id}`).style('display', 'inline');
            this.svg.select(`.bar-arrow_${item.id}`).style('display', 'inline');
        };

        const xScale = scaleLinear().domain([0, 1])
                           .range([0, this.size.width - this.size.xPaddingRight]);

        this.svg = select(this.ref.current);
        const rects = this.svg.selectAll('rect.bar');
        let xMarker = 0;

        this.svg.attr('width', this.size.width)
            .attr('height', this.size.height);

        this.svg.attr('viewBox', `0 0 ${this.size.width} ${this.size.height}`)
            .attr('preserveAspectRatio', 'xMinYMin meet');

        rects.data(data).enter().append('rect')
            .attr('class', d => 'bar bar-' + d.id)
            .attr('width', d => {
                if (d.value === undefined) {
                    return xScale(0);
                } else {
                    return xScale(d.value / 100).toFixed(1);
                }
            })
            .attr('x', (d, i) => {
                if (d.value === undefined) d.value = 0;

                const myXMarker = xMarker;
                xMarker += d.value / 100;

                // append circle
                this.svg.append('circle')
                    .attr('r', 8)
                    .attr('class', () => 'bar-arrow bar-arrow_' + d.id)
                    .attr('cx', () => this.size.xPaddingLeft + xScale(
                        myXMarker + ((xMarker - myXMarker) / 2)
                    ))
                    .attr('cy', this.size.barYPosition + this.size.barHeight - 3)
                    .style('fill', () => this.colors[i])
                    .style('opacity', () => {
                        if (d.value < this.arrowIgnoreThreshold) return 0;
                    });

                // append text labels
                this.svg.append('text')
                    .attr('class', `bar-label bar-label_${d.id}`)
                    .attr('text-anchor', 'middle')
                    .attr('x', () => this.size.xPaddingLeft + xScale(
                        myXMarker + ((xMarker - myXMarker) / 2))
                    )
                    .attr('y', this.size.barYPosition + this.size.barHeight + 22)
                    .text(`${d.name} (${prettifyNumber(d.value)}%)`)
                    .style('fill', '#000000');

                return this.size.xPaddingLeft + xScale(myXMarker);
            })
            .attr('y', this.size.barYPosition)
            .attr('height', this.size.barHeight)
            .style('fill', (d, i) => this.colors[i])

            // Show the currently hovered or clicked bar's arrow and label.
            // d3-selection passes the event first and the bar's datum second.
            .on('mouseenter click', (mouseEvent, item) => showBarItem(item));

        // Show the segment chosen before a resize redraw, or else the first.
        const shownItem = data.find(item => item.id === this.shownItemId) || data[0];
        if (shownItem) showBarItem(shownItem);
    };

    render() {
        return (
            <div className="summary-metric">
                <h4>{this.props.title}</h4>
                <svg ref={this.ref} />
            </div>
        );
    }
}
