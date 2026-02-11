import { useRef, useEffect } from 'react';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

export default function Report({ analysis, ownData, competitorData }) {
    const viewsChartRef = useRef(null);
    const engagementChartRef = useRef(null);
    const viewsChartInstance = useRef(null);
    const engagementChartInstance = useRef(null);

    useEffect(() => {
        if (!analysis?.channelMetrics) return;

        const metrics = analysis.channelMetrics.filter(m => m.channel.id);
        const labels = metrics.map(m => m.channel.title);
        const colors = metrics.map(m =>
            m.isOwn ? 'rgba(99, 102, 241, 0.8)' : 'rgba(245, 158, 11, 0.8)'
        );
        const borderColors = metrics.map(m =>
            m.isOwn ? 'rgba(99, 102, 241, 1)' : 'rgba(245, 158, 11, 1)'
        );

        // Views chart
        if (viewsChartRef.current) {
            if (viewsChartInstance.current) viewsChartInstance.current.destroy();
            viewsChartInstance.current = new Chart(viewsChartRef.current, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Média de Views',
                        data: metrics.map(m => m.avgViews),
                        backgroundColor: colors,
                        borderColor: borderColors,
                        borderWidth: 1,
                        borderRadius: 6,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => `Média: ${formatNumber(ctx.raw)} views`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: '#9494c0',
                                callback: (val) => formatNumber(val)
                            },
                            grid: { color: 'rgba(42, 42, 90, 0.5)' }
                        },
                        x: {
                            ticks: { color: '#9494c0', maxRotation: 45 },
                            grid: { display: false }
                        }
                    }
                }
            });
        }

        // Engagement chart
        if (engagementChartRef.current) {
            if (engagementChartInstance.current) engagementChartInstance.current.destroy();
            engagementChartInstance.current = new Chart(engagementChartRef.current, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Taxa de Engajamento (%)',
                        data: metrics.map(m => m.avgEngagement),
                        backgroundColor: metrics.map(m =>
                            m.isOwn ? 'rgba(139, 92, 246, 0.8)' : 'rgba(34, 197, 94, 0.8)'
                        ),
                        borderColor: metrics.map(m =>
                            m.isOwn ? 'rgba(139, 92, 246, 1)' : 'rgba(34, 197, 94, 1)'
                        ),
                        borderWidth: 1,
                        borderRadius: 6,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => `Engajamento: ${ctx.raw.toFixed(2)}%`
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: '#9494c0',
                                callback: (val) => val + '%'
                            },
                            grid: { color: 'rgba(42, 42, 90, 0.5)' }
                        },
                        x: {
                            ticks: { color: '#9494c0', maxRotation: 45 },
                            grid: { display: false }
                        }
                    }
                }
            });
        }

        return () => {
            if (viewsChartInstance.current) viewsChartInstance.current.destroy();
            if (engagementChartInstance.current) engagementChartInstance.current.destroy();
        };
    }, [analysis]);

    if (!analysis) return null;

    const { insights, recommendations, summary } = analysis;

    return (
        <div className="results-section">
            {/* Summary Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{summary.totalChannelsAnalyzed}</div>
                    <div className="stat-label">Canais Analisados</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{summary.totalVideosAnalyzed}</div>
                    <div className="stat-label">Vídeos Analisados</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{formatNumber(summary.ownAvgViews)}</div>
                    <div className="stat-label">Suas Views Médias</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{formatNumber(summary.competitorAvgViews)}</div>
                    <div className="stat-label">Views Médias Concorrentes</div>
                </div>
            </div>

            {/* Charts */}
            <div className="config-grid">
                <div className="chart-container">
                    <h3>📊 Média de Views por Canal</h3>
                    <div className="chart-wrapper">
                        <canvas ref={viewsChartRef}></canvas>
                    </div>
                </div>
                <div className="chart-container">
                    <h3>💬 Taxa de Engajamento por Canal</h3>
                    <div className="chart-wrapper">
                        <canvas ref={engagementChartRef}></canvas>
                    </div>
                </div>
            </div>

            {/* Insights */}
            {insights.length > 0 && (
                <div className="report-card">
                    <h3>💡 Insights</h3>
                    <ul className="insight-list">
                        {insights.map((insight, index) => (
                            <li key={index} className="insight-item">
                                <span className="insight-icon">
                                    {insight.type === 'success' ? '✅' : insight.type === 'warning' ? '⚠️' : 'ℹ️'}
                                </span>
                                <span>{insight.text}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Recommendations */}
            {recommendations.length > 0 && (
                <div className="report-card">
                    <h3>🎬 Conteúdos Recomendados para Gravar</h3>
                    <div className="recommendations-grid">
                        {recommendations.map((rec, index) => (
                            <div key={index} className="rec-card">
                                <span className={`rec-priority priority-${rec.priority}`}>
                                    {rec.priority === 'high' ? '🔥 Alta Prioridade' :
                                        rec.priority === 'medium' ? '⭐ Média Prioridade' :
                                            '💡 Sugestão'}
                                </span>
                                <h4>{rec.title}</h4>
                                <p>{rec.reason}</p>
                                {rec.basedOn && rec.basedOn.length > 0 && (
                                    <div className="rec-meta">
                                        <span className="rec-meta-item">
                                            📌 Baseado em: {rec.basedOn.slice(0, 2).join(', ')}
                                        </span>
                                    </div>
                                )}
                                {rec.potentialViews > 0 && (
                                    <div className="rec-meta" style={{ marginTop: 6 }}>
                                        <span className="rec-meta-item">
                                            👁️ Potencial: {formatNumber(rec.potentialViews)} views
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
