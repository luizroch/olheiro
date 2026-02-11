import { useState, useEffect } from 'react';

const STORAGE_KEY = 'youtube-olheiro-config';

function loadSaved() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return data || {};
    } catch { return {}; }
}

function saveConfig(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function ConfigPanel({ onAnalyze, loading }) {
    const saved = loadSaved();
    const [apiKey, setApiKey] = useState(saved.apiKey || '');
    const [ownChannel, setOwnChannel] = useState(saved.ownChannel || '');
    const [competitors, setCompetitors] = useState(saved.competitors?.length ? saved.competitors : ['']);
    const [videoCount, setVideoCount] = useState(saved.videoCount || 5);
    const [daysPeriod, setDaysPeriod] = useState(saved.daysPeriod || 7);

    // Salvar sempre que mudar
    useEffect(() => {
        saveConfig({ apiKey, ownChannel, competitors, videoCount, daysPeriod });
    }, [apiKey, ownChannel, competitors, videoCount, daysPeriod]);

    const addCompetitor = () => {
        setCompetitors([...competitors, '']);
    };

    const removeCompetitor = (index) => {
        if (competitors.length > 1) {
            setCompetitors(competitors.filter((_, i) => i !== index));
        }
    };

    const updateCompetitor = (index, value) => {
        const updated = [...competitors];
        updated[index] = value;
        setCompetitors(updated);
    };

    const handleSubmit = () => {
        const validCompetitors = competitors.filter(c => c.trim());
        if (!apiKey.trim() || !ownChannel.trim() || validCompetitors.length === 0) return;

        onAnalyze({
            apiKey: apiKey.trim(),
            ownChannel: ownChannel.trim(),
            competitors: validCompetitors,
            videoCount,
            daysPeriod,
        });
    };

    const isValid = apiKey.trim() && ownChannel.trim() && competitors.some(c => c.trim());

    return (
        <div className="config-panel">
            <h2>
                <span style={{ fontSize: '1.3rem' }}>⚙️</span>
                Configuração da Análise
            </h2>

            <div className="config-grid">
                <div className="form-group config-full">
                    <label>🔑 API Key do YouTube</label>
                    <input
                        type="password"
                        placeholder="Cole sua chave da YouTube Data API v3 aqui"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                    />
                </div>

                <div className="form-group config-full">
                    <label>📺 Seu Canal</label>
                    <input
                        type="text"
                        placeholder="@seucanal ou URL do canal"
                        value={ownChannel}
                        onChange={(e) => setOwnChannel(e.target.value)}
                    />
                </div>
            </div>

            <div className="competitors-section">
                <h3>
                    <span>🎯</span> Canais Concorrentes
                </h3>
                {competitors.map((comp, index) => (
                    <div key={index} className="competitor-item">
                        <input
                            type="text"
                            placeholder={`@concorrente${index + 1} ou URL do canal`}
                            value={comp}
                            onChange={(e) => updateCompetitor(index, e.target.value)}
                        />
                        {competitors.length > 1 && (
                            <button
                                className="btn btn-danger btn-sm"
                                onClick={() => removeCompetitor(index)}
                            >
                                ✕
                            </button>
                        )}
                    </div>
                ))}
                <button className="btn btn-secondary btn-sm" onClick={addCompetitor}>
                    + Adicionar Concorrente
                </button>
            </div>

            <div className="config-grid" style={{ marginBottom: '28px' }}>
                <div className="range-group">
                    <div className="range-header">
                        <label>📊 Quantidade de Vídeos</label>
                        <span className="range-value">{videoCount}</span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max="20"
                        value={videoCount}
                        onChange={(e) => setVideoCount(parseInt(e.target.value))}
                    />
                </div>

                <div className="range-group">
                    <div className="range-header">
                        <label>📅 Período (dias)</label>
                        <span className="range-value">{daysPeriod} dias</span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max="90"
                        value={daysPeriod}
                        onChange={(e) => setDaysPeriod(parseInt(e.target.value))}
                    />
                </div>
            </div>

            <button
                className="btn btn-primary btn-lg btn-block"
                onClick={handleSubmit}
                disabled={!isValid || loading}
            >
                {loading ? (
                    <>
                        <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                        Analisando...
                    </>
                ) : (
                    <>
                        🔍 Analisar Concorrentes
                    </>
                )}
            </button>
        </div>
    );
}
