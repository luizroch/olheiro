/**
 * Generate analysis report comparing own channel vs competitors
 */
export function generateAnalysis(ownData, competitorData) {
    const allChannels = [ownData, ...competitorData];

    // Calculate metrics for each channel
    const channelMetrics = allChannels.map(ch => {
        const videos = ch.videos || [];
        const totalViews = videos.reduce((sum, v) => sum + (v.stats?.viewCount || 0), 0);
        const totalLikes = videos.reduce((sum, v) => sum + (v.stats?.likeCount || 0), 0);
        const totalComments = videos.reduce((sum, v) => sum + (v.stats?.commentCount || 0), 0);
        const avgViews = videos.length > 0 ? Math.round(totalViews / videos.length) : 0;
        const avgLikes = videos.length > 0 ? Math.round(totalLikes / videos.length) : 0;
        const avgComments = videos.length > 0 ? Math.round(totalComments / videos.length) : 0;
        const avgEngagement = totalViews > 0
            ? ((totalLikes + totalComments) / totalViews * 100).toFixed(2)
            : '0.00';

        return {
            channel: ch.channel,
            isOwn: ch.isOwn,
            videoCount: videos.length,
            totalViews,
            totalLikes,
            totalComments,
            avgViews,
            avgLikes,
            avgComments,
            avgEngagement: parseFloat(avgEngagement),
            bestVideo: videos.length > 0
                ? videos.reduce((best, v) => (v.stats?.viewCount || 0) > (best.stats?.viewCount || 0) ? v : best, videos[0])
                : null,
        };
    });

    const ownMetrics = channelMetrics.find(m => m.isOwn);
    const compMetrics = channelMetrics.filter(m => !m.isOwn && m.channel.id);

    // Generate insights
    const insights = [];

    if (ownMetrics && compMetrics.length > 0) {
        // Average views comparison
        const compAvgViews = compMetrics.reduce((sum, c) => sum + c.avgViews, 0) / compMetrics.length;
        const viewsRatio = ownMetrics.avgViews / (compAvgViews || 1);

        if (viewsRatio > 1.2) {
            insights.push({
                type: 'success',
                text: `Suas views médias (${formatNumber(ownMetrics.avgViews)}) estão ${Math.round((viewsRatio - 1) * 100)}% acima da média dos concorrentes (${formatNumber(Math.round(compAvgViews))}). Ótimo desempenho!`
            });
        } else if (viewsRatio < 0.8) {
            insights.push({
                type: 'warning',
                text: `Suas views médias (${formatNumber(ownMetrics.avgViews)}) estão ${Math.round((1 - viewsRatio) * 100)}% abaixo da média dos concorrentes (${formatNumber(Math.round(compAvgViews))}). Há oportunidade de crescimento.`
            });
        } else {
            insights.push({
                type: 'info',
                text: `Suas views médias (${formatNumber(ownMetrics.avgViews)}) estão na faixa da média dos concorrentes (${formatNumber(Math.round(compAvgViews))}).`
            });
        }

        // Engagement comparison
        const compAvgEngagement = compMetrics.reduce((sum, c) => sum + c.avgEngagement, 0) / compMetrics.length;

        if (ownMetrics.avgEngagement > compAvgEngagement * 1.2) {
            insights.push({
                type: 'success',
                text: `Sua taxa de engajamento (${ownMetrics.avgEngagement}%) é superior à média dos concorrentes (${compAvgEngagement.toFixed(2)}%). Seu público é mais engajado!`
            });
        } else if (ownMetrics.avgEngagement < compAvgEngagement * 0.8) {
            insights.push({
                type: 'warning',
                text: `Sua taxa de engajamento (${ownMetrics.avgEngagement}%) está abaixo da média dos concorrentes (${compAvgEngagement.toFixed(2)}%). Tente incentivar mais interação nos vídeos.`
            });
        }

        // Best performing competitor
        const bestComp = compMetrics.reduce((best, c) => c.avgViews > best.avgViews ? c : best, compMetrics[0]);
        if (bestComp.bestVideo) {
            insights.push({
                type: 'info',
                text: `O melhor vídeo entre os concorrentes é "${bestComp.bestVideo.title}" de ${bestComp.channel.title} com ${formatNumber(bestComp.bestVideo.stats?.viewCount || 0)} views.`
            });
        }

        // Comments ratio insight
        const compAvgComments = compMetrics.reduce((sum, c) => sum + c.avgComments, 0) / compMetrics.length;
        if (ownMetrics.avgComments < compAvgComments * 0.5) {
            insights.push({
                type: 'warning',
                text: `Seus vídeos recebem em média ${formatNumber(ownMetrics.avgComments)} comentários vs ${formatNumber(Math.round(compAvgComments))} dos concorrentes. Use mais CTAs para estimular comentários.`
            });
        }
    }

    // Generate content recommendations
    const recommendations = generateRecommendations(ownData, competitorData, channelMetrics);

    return {
        channelMetrics,
        insights,
        recommendations,
        summary: {
            totalChannelsAnalyzed: allChannels.length,
            totalVideosAnalyzed: channelMetrics.reduce((sum, c) => sum + c.videoCount, 0),
            ownAvgViews: ownMetrics?.avgViews || 0,
            competitorAvgViews: compMetrics.length > 0
                ? Math.round(compMetrics.reduce((sum, c) => sum + c.avgViews, 0) / compMetrics.length)
                : 0,
        }
    };
}

function generateRecommendations(ownData, competitorData, channelMetrics) {
    const recommendations = [];
    const ownVideoTitles = (ownData.videos || []).map(v => v.title.toLowerCase());

    // Collect all competitor videos sorted by performance
    const allCompVideos = [];
    for (const comp of competitorData) {
        for (const video of comp.videos || []) {
            if (video.stats) {
                allCompVideos.push({
                    ...video,
                    channelTitle: comp.channel.title,
                    engagement: video.stats.viewCount > 0
                        ? ((video.stats.likeCount + video.stats.commentCount) / video.stats.viewCount * 100)
                        : 0,
                });
            }
        }
    }

    // Sort by views
    allCompVideos.sort((a, b) => (b.stats?.viewCount || 0) - (a.stats?.viewCount || 0));

    // Extract themes/keywords from top videos
    const topVideos = allCompVideos.slice(0, 10);
    const themes = extractThemes(topVideos);

    // Generate recommendations based on top-performing competitor content
    if (topVideos.length > 0) {
        // Recommend topics from highest-viewed competitor videos
        const topThemes = themes.slice(0, 5);
        for (let i = 0; i < Math.min(topThemes.length, 3); i++) {
            const theme = topThemes[i];
            const avgViews = theme.count > 0
                ? Math.round(theme.totalViews / theme.count)
                : 0;

            recommendations.push({
                priority: 'high',
                title: `Reagir a: "${theme.word}"`,
                reason: `${theme.count} vídeo(s) dos concorrentes sobre este conteúdo com média de ${formatNumber(avgViews)} views.`,
                basedOn: theme.videos ? theme.videos.map(v => v.videoTitle).slice(0, 2) : [],
                potentialViews: avgViews,
            });
        }
    }

    // High engagement content recommendation
    const highEngagement = allCompVideos
        .filter(v => v.engagement > 5)
        .sort((a, b) => b.engagement - a.engagement);

    if (highEngagement.length > 0) {
        const topEngaged = highEngagement[0];
        recommendations.push({
            priority: 'medium',
            title: `Formato de alto engajamento: "${topEngaged.title}"`,
            reason: `Taxa de engajamento de ${topEngaged.engagement.toFixed(1)}% no canal ${topEngaged.channelTitle}. Adapte o formato para seu canal.`,
            basedOn: [topEngaged.title],
            potentialViews: topEngaged.stats?.viewCount || 0,
        });
    }

    // Videos with lots of comments (controversial/discussable)
    const highComments = allCompVideos
        .filter(v => (v.stats?.commentCount || 0) > 50)
        .sort((a, b) => (b.stats?.commentCount || 0) - (a.stats?.commentCount || 0));

    if (highComments.length > 0) {
        recommendations.push({
            priority: 'medium',
            title: `Tema que gera discussão: "${highComments[0].title}"`,
            reason: `${formatNumber(highComments[0].stats?.commentCount || 0)} comentários indicam alto interesse do público em debater este assunto.`,
            basedOn: [highComments[0].title],
            potentialViews: highComments[0].stats?.viewCount || 0,
        });
    }

    // General strategic recommendations
    const ownMetrics = channelMetrics.find(m => m.isOwn);
    const compMetrics = channelMetrics.filter(m => !m.isOwn && m.channel.id);

    if (ownMetrics && compMetrics.length > 0) {
        const compAvgFreq = compMetrics.reduce((sum, c) => sum + c.videoCount, 0) / compMetrics.length;
        if (ownMetrics.videoCount < compAvgFreq) {
            recommendations.push({
                priority: 'high',
                title: 'Aumentar frequência de postagem',
                reason: `Você postou ${ownMetrics.videoCount} vídeos no período vs média de ${compAvgFreq.toFixed(1)} dos concorrentes. Maior frequência tende a aumentar alcance.`,
                basedOn: [],
                potentialViews: 0,
            });
        }
    }

    // Fallback if no recommendations
    if (recommendations.length === 0) {
        recommendations.push({
            priority: 'low',
            title: 'Analisar títulos dos concorrentes',
            reason: 'Estude os padrões de títulos que geram mais views e adapte para o seu estilo.',
            basedOn: topVideos.slice(0, 3).map(v => v.title),
            potentialViews: 0,
        });
    }

    return recommendations;
}

function extractThemes(videos) {
    // Palavras genéricas + palavras comuns de nicho de react/reação que não indicam o CONTEÚDO
    const stopWords = new Set([
        'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das',
        'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'com', 'sem', 'sob',
        'que', 'e', 'ou', 'mas', 'se', 'não', 'como', 'mais', 'muito', 'já',
        'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
        'is', 'are', 'was', 'were', 'be', 'been', 'being', 'and', 'or', 'but',
        'this', 'that', 'it', 'its', 'my', 'his', 'her', 'our', 'your', 'their',
        '-', '|', '/', '\\', '#', '!', '?', ',', '.', ':', ';',
        'eu', 'ele', 'ela', 'você', 'nós', 'eles', 'elas',
        'esse', 'essa', 'este', 'esta', 'isso', 'isto', 'aquele', 'aquela',
        'foi', 'vai', 'ter', 'ser', 'está', 'era', 'tem', 'são', 'sobre',
        // Palavras genéricas de nicho react/reação/YouTube
        'react', 'reacts', 'reaction', 'reactions', 'reacting', 'reagindo',
        'reagiu', 'reagiram', 'reage', 'reação', 'reações',
        'video', 'vídeo', 'videos', 'vídeos', 'clipe', 'clipes',
        'clip', 'clips', 'official', 'oficial', 'music', 'musica', 'música',
        'primeiro', 'primeira', 'vez', 'parte', 'part', 'episode',
        'episódio', 'episodio', 'cap', 'capitulo', 'capítulo',
        'temporada', 'season', 'trailer', 'review', 'análise', 'analise',
        'melhor', 'melhores', 'best', 'worst', 'pior', 'piores',
        'top', 'novo', 'nova', 'new', 'feat', 'vol',
    ]);

    // Extrair o ASSUNTO/CONTEÚDO dos títulos, não palavras soltas
    const topics = [];

    for (const video of videos) {
        const title = video.title;

        // Tentar extrair o conteúdo entre separadores comuns (|, -, :)
        const segments = title.split(/[|]/).map(s => s.trim()).filter(Boolean);

        for (const segment of segments) {
            // Limpar o segmento removendo palavras de nicho
            const cleaned = segment
                .replace(/\b(react|reacts|reaction|reagindo|reagiu|reage|reação)\b/gi, '')
                .replace(/\b(primeiro|primeira|vez|parte|part)\s*\d*/gi, '')
                .replace(/[^\w\sàáâãéêíóôõúç'-]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            // Se o segmento limpo tem conteúdo significativo (não é só nome de canal)
            if (cleaned.length > 3 && !isChannelName(cleaned, videos)) {
                topics.push({
                    topic: cleaned,
                    videoTitle: title,
                    views: video.stats?.viewCount || 0,
                    channelTitle: video.channelTitle,
                });
            }
        }
    }

    // Agrupar tópicos similares
    const groupedTopics = groupSimilarTopics(topics);

    return groupedTopics;
}

// Verifica se um texto parece ser nome de canal
function isChannelName(text, videos) {
    const channelNames = [...new Set(videos.map(v => (v.channelTitle || '').toLowerCase()))];
    const lower = text.toLowerCase().trim();
    return channelNames.some(name =>
        lower === name ||
        lower.includes(name) ||
        name.includes(lower)
    );
}

// Agrupa tópicos similares baseado em palavras em comum
function groupSimilarTopics(topics) {
    const groups = [];
    const used = new Set();

    for (let i = 0; i < topics.length; i++) {
        if (used.has(i)) continue;

        const group = {
            word: topics[i].topic,
            videos: [topics[i]],
            totalViews: topics[i].views,
            count: 1,
        };
        used.add(i);

        const wordsA = new Set(topics[i].topic.toLowerCase().split(/\s+/).filter(w => w.length > 2));

        for (let j = i + 1; j < topics.length; j++) {
            if (used.has(j)) continue;

            const wordsB = new Set(topics[j].topic.toLowerCase().split(/\s+/).filter(w => w.length > 2));
            const overlap = [...wordsA].filter(w => wordsB.has(w)).length;
            const similarity = overlap / Math.min(wordsA.size, wordsB.size);

            if (similarity >= 0.4 || topics[i].topic.toLowerCase().includes(topics[j].topic.toLowerCase()) || topics[j].topic.toLowerCase().includes(topics[i].topic.toLowerCase())) {
                group.videos.push(topics[j]);
                group.totalViews += topics[j].views;
                group.count++;
                used.add(j);
            }
        }

        groups.push(group);
    }

    return groups
        .sort((a, b) => b.totalViews - a.totalViews)
        .slice(0, 10);
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}
