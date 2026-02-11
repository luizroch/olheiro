import { useState } from 'react';
import ConfigPanel from './components/ConfigPanel';
import VideoTable from './components/VideoTable';
import Report from './components/Report';

export default function App() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    const [activeTab, setActiveTab] = useState('videos');

    const handleAnalyze = async (config) => {
        setLoading(true);
        setError(null);
        setResults(null);

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Erro ao analisar canais');
            }

            setResults(data);
            setActiveTab('videos');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <header className="header">
                <div className="header-brand">
                    <div className="logo-icon">🔭</div>
                    <div>
                        <h1>YouTube Olheiro</h1>
                        <span>Análise de Concorrentes</span>
                    </div>
                </div>
                <div className="header-status">
                    <span className="status-dot"></span>
                    Pronto para análise
                </div>
            </header>

            <main className="app-container">
                <ConfigPanel onAnalyze={handleAnalyze} loading={loading} />

                {error && (
                    <div className="error-container">
                        <span style={{ fontSize: '1.3rem' }}>❌</span>
                        <p>{error}</p>
                    </div>
                )}

                {loading && (
                    <div className="loading-container">
                        <div className="spinner"></div>
                        <p className="loading-text">Analisando canais... Isso pode levar alguns segundos.</p>
                    </div>
                )}

                {results && !loading && (
                    <div className="results-section">
                        <div className="tabs">
                            <button
                                className={`tab ${activeTab === 'videos' ? 'active' : ''}`}
                                onClick={() => setActiveTab('videos')}
                            >
                                📺 Vídeos por Canal
                            </button>
                            <button
                                className={`tab ${activeTab === 'report' ? 'active' : ''}`}
                                onClick={() => setActiveTab('report')}
                            >
                                📊 Relatório & Recomendações
                            </button>
                        </div>

                        {activeTab === 'videos' && (
                            <>
                                <VideoTable channelData={results.own} />
                                {results.competitors.map((comp, i) => (
                                    <VideoTable key={i} channelData={comp} />
                                ))}
                            </>
                        )}

                        {activeTab === 'report' && (
                            <Report
                                analysis={results.analysis}
                                ownData={results.own}
                                competitorData={results.competitors}
                            />
                        )}
                    </div>
                )}

                {!results && !loading && !error && (
                    <div className="empty-state">
                        <div className="empty-icon">🔭</div>
                        <h2>Pronto para espionar a concorrência?</h2>
                        <p>Configure seu canal e adicione seus concorrentes acima para começar a análise.</p>
                    </div>
                )}
            </main>
        </>
    );
}
