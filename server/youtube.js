import { google } from 'googleapis';

function getYoutube(apiKey) {
    return google.youtube({ version: 'v3', auth: apiKey });
}

/**
 * Resolve a channel identifier (handle, URL, or ID) to channel info
 */
export async function getChannelInfo(apiKey, identifier) {
    const youtube = getYoutube(apiKey);
    let channelId = identifier.trim();

    // Clean up the identifier
    if (channelId.includes('youtube.com')) {
        // Extract from URL
        const handleMatch = channelId.match(/@([\w-]+)/);
        const channelMatch = channelId.match(/channel\/([\w-]+)/);
        if (handleMatch) {
            channelId = '@' + handleMatch[1];
        } else if (channelMatch) {
            channelId = channelMatch[1];
        }
    }

    let response;

    if (channelId.startsWith('@')) {
        // Search by handle
        response = await youtube.channels.list({
            part: 'snippet,statistics',
            forHandle: channelId.substring(1),
        });
    } else if (channelId.startsWith('UC')) {
        // Direct channel ID
        response = await youtube.channels.list({
            part: 'snippet,statistics',
            id: channelId,
        });
    } else {
        // Try as handle without @
        response = await youtube.channels.list({
            part: 'snippet,statistics',
            forHandle: channelId,
        });

        // If not found, try as username
        if (!response.data.items || response.data.items.length === 0) {
            response = await youtube.channels.list({
                part: 'snippet,statistics',
                forUsername: channelId,
            });
        }
    }

    if (!response.data.items || response.data.items.length === 0) {
        throw new Error(`Canal "${identifier}" não encontrado. Use @handle, URL ou ID do canal.`);
    }

    const channel = response.data.items[0];
    return {
        id: channel.id,
        title: channel.snippet.title,
        description: channel.snippet.description,
        thumbnail: channel.snippet.thumbnails?.medium?.url || channel.snippet.thumbnails?.default?.url,
        subscriberCount: parseInt(channel.statistics.subscriberCount) || 0,
        videoCount: parseInt(channel.statistics.videoCount) || 0,
        viewCount: parseInt(channel.statistics.viewCount) || 0,
    };
}

/**
 * Get recent videos from a channel within a date range, sorted by views
 */
export async function getRecentVideos(apiKey, channelId, maxResults = 5, days = 7) {
    const youtube = getYoutube(apiKey);

    const publishedAfter = new Date();
    publishedAfter.setDate(publishedAfter.getDate() - days);

    // Search for recent videos
    const searchResponse = await youtube.search.list({
        part: 'snippet',
        channelId: channelId,
        type: 'video',
        order: 'viewCount',
        maxResults: Math.min(maxResults * 2, 50), // fetch more to filter
        publishedAfter: publishedAfter.toISOString(),
    });

    if (!searchResponse.data.items || searchResponse.data.items.length === 0) {
        return [];
    }

    const videos = searchResponse.data.items.map(item => ({
        id: item.id.videoId,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
        publishedAt: item.snippet.publishedAt,
        channelTitle: item.snippet.channelTitle,
    }));

    return videos.slice(0, maxResults);
}

/**
 * Get detailed stats for a list of video IDs
 */
export async function getVideoStats(apiKey, videoIds) {
    if (!videoIds || videoIds.length === 0) return [];

    const youtube = getYoutube(apiKey);

    const response = await youtube.videos.list({
        part: 'statistics,contentDetails',
        id: videoIds.join(','),
    });

    if (!response.data.items) return [];

    return response.data.items.map(item => ({
        id: item.id,
        viewCount: parseInt(item.statistics.viewCount) || 0,
        likeCount: parseInt(item.statistics.likeCount) || 0,
        commentCount: parseInt(item.statistics.commentCount) || 0,
        duration: item.contentDetails?.duration || '',
    }));
}
