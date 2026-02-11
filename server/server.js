import express from 'express';
import cors from 'cors';
import { getChannelInfo, getRecentVideos, getVideoStats } from './youtube.js';
import { generateAnalysis } from './analyzer.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Analyze channels
app.post('/api/analyze', async (req, res) => {
    try {
        const { apiKey, ownChannel, competitors, videoCount, daysPeriod } = req.body;

        if (!apiKey) {
            return res.status(400).json({ error: 'API Key do YouTube é obrigatória' });
        }

        if (!ownChannel) {
            return res.status(400).json({ error: 'Seu canal é obrigatório' });
        }

        if (!competitors || competitors.length === 0) {
            return res.status(400).json({ error: 'Adicione pelo menos 1 concorrente' });
        }

        const maxVideos = videoCount || 5;
        const days = daysPeriod || 7;

        // Get own channel data
        console.log(`📡 Buscando dados do seu canal: ${ownChannel}`);
        const ownChannelInfo = await getChannelInfo(apiKey, ownChannel);
        const ownVideos = await getRecentVideos(apiKey, ownChannelInfo.id, maxVideos, days);
        const ownVideoStats = ownVideos.length > 0 ? await getVideoStats(apiKey, ownVideos.map(v => v.id)) : [];

        const ownData = {
            channel: ownChannelInfo,
            videos: ownVideos.map((v, i) => ({
                ...v,
                stats: ownVideoStats[i] || { viewCount: 0, likeCount: 0, commentCount: 0 }
            })),
            isOwn: true,
        };

        // Get competitor data
        const competitorData = [];
        for (const comp of competitors) {
            try {
                console.log(`📡 Buscando dados do concorrente: ${comp}`);
                const channelInfo = await getChannelInfo(apiKey, comp);
                const videos = await getRecentVideos(apiKey, channelInfo.id, maxVideos, days);
                const videoStats = videos.length > 0 ? await getVideoStats(apiKey, videos.map(v => v.id)) : [];

                competitorData.push({
                    channel: channelInfo,
                    videos: videos.map((v, i) => ({
                        ...v,
                        stats: videoStats[i] || { viewCount: 0, likeCount: 0, commentCount: 0 }
                    })),
                    isOwn: false,
                });
            } catch (err) {
                console.error(`❌ Erro ao buscar canal ${comp}:`, err.message);
                competitorData.push({
                    channel: { title: comp, id: null, error: err.message },
                    videos: [],
                    isOwn: false,
                });
            }
        }

        // Generate analysis report
        const analysis = generateAnalysis(ownData, competitorData);

        res.json({
            own: ownData,
            competitors: competitorData,
            analysis,
        });
    } catch (err) {
        console.error('❌ Erro na análise:', err);
        res.status(500).json({ error: err.message || 'Erro interno do servidor' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 YouTube Olheiro API rodando na porta ${PORT}`);
});
