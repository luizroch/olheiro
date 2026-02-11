import { useState } from 'react';

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

function getEngagementClass(rate) {
    if (rate >= 5) return 'engagement-high';
    if (rate >= 2) return 'engagement-medium';
    return 'engagement-low';
}

export default function VideoTable({ channelData }) {
    const [sortField, setSortField] = useState('viewCount');
    const [sortDir, setSortDir] = useState('desc');

    const handleSort = (field) => {
        if (sortField === field) {
            setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
        } else {
            setSortField(field);
            setSortDir('desc');
        }
    };

    const videos = (channelData.videos || [])
        .map(v => {
            const views = v.stats?.viewCount || 0;
            const likes = v.stats?.likeCount || 0;
            const comments = v.stats?.commentCount || 0;
            const engagement = views > 0 ? ((likes + comments) / views * 100) : 0;
            return { ...v, views, likes, comments, engagement };
        })
        .sort((a, b) => {
            const aVal = a[sortField] || a.stats?.[sortField] || 0;
            const bVal = b[sortField] || b.stats?.[sortField] || 0;
            return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
        });

    const channel = channelData.channel;
    const isOwn = channelData.isOwn;

    if (channel.error) {
        return (
            <div className="channel-card">
                <div className="channel-header">
                    <div className="channel-avatar">❌</div>
                    <div className="channel-info">
                        <h3>{channel.title}</h3>
                        <p style={{ color: 'var(--danger)' }}>{channel.error}</p>
                    </div>
                </div>
            </div>
        );
    }

    const sortIcon = (field) => {
        if (sortField !== field) return ' ↕';
        return sortDir === 'desc' ? ' ↓' : ' ↑';
    };

    return (
        <div className={`channel-card ${isOwn ? 'own-channel' : ''}`}>
            <div className="channel-header">
                {channel.thumbnail ? (
                    <img
                        src={channel.thumbnail}
                        alt={channel.title}
                        className="channel-avatar"
                        style={{ objectFit: 'cover' }}
                    />
                ) : (
                    <div className="channel-avatar">
                        {channel.title?.[0]?.toUpperCase() || '?'}
                    </div>
                )}
                <div className="channel-info">
                    <h3>{channel.title}</h3>
                    <p>
                        {formatNumber(channel.subscriberCount)} inscritos • {formatNumber(channel.viewCount)} views totais
                    </p>
                </div>
                <span className={`channel-badge ${isOwn ? 'badge-own' : 'badge-competitor'}`}>
                    {isOwn ? '👤 Seu Canal' : '🎯 Concorrente'}
                </span>
            </div>

            {videos.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                    Nenhum vídeo encontrado no período selecionado.
                </p>
            ) : (
                <div className="video-table-wrapper">
                    <table className="video-table">
                        <thead>
                            <tr>
                                <th style={{ minWidth: 350 }}>Vídeo</th>
                                <th className={sortField === 'views' ? 'sorted' : ''} onClick={() => handleSort('views')}>
                                    Views{sortIcon('views')}
                                </th>
                                <th className={sortField === 'likes' ? 'sorted' : ''} onClick={() => handleSort('likes')}>
                                    Likes{sortIcon('likes')}
                                </th>
                                <th className={sortField === 'comments' ? 'sorted' : ''} onClick={() => handleSort('comments')}>
                                    Comentários{sortIcon('comments')}
                                </th>
                                <th className={sortField === 'engagement' ? 'sorted' : ''} onClick={() => handleSort('engagement')}>
                                    Engajamento{sortIcon('engagement')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {videos.map((video, index) => (
                                <tr key={video.id || index}>
                                    <td>
                                        <div className="video-title-cell">
                                            {video.thumbnail && (
                                                <img src={video.thumbnail} alt="" className="video-thumb" />
                                            )}
                                            <span className="video-title">
                                                <a
                                                    href={`https://youtube.com/watch?v=${video.id}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    {video.title}
                                                </a>
                                            </span>
                                        </div>
                                    </td>
                                    <td className="metric-cell">{formatNumber(video.views)}</td>
                                    <td className="metric-cell">{formatNumber(video.likes)}</td>
                                    <td className="metric-cell">{formatNumber(video.comments)}</td>
                                    <td>
                                        <span className={`engagement-badge ${getEngagementClass(video.engagement)}`}>
                                            {video.engagement.toFixed(2)}%
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
