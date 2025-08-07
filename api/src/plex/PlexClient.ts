/**
 * PlexClient wraps the 'plex-api' npm library to provide query helpers for Plex Media Server.
 * 
 * Usage:
 *   import PlexClient from './PlexClient';
 *   const plex = new PlexClient();
 *   await plex.getSections();
 *   await plex.getItemsInSection(sectionKey);
 *   await plex.getMetadata(ratingKey);
 *   await plex.getStreamUrl(ratingKey);
 * 
 * Environment variables required:
 *   PLEX_HOST, PLEX_PORT, PLEX_TOKEN
 */

import PlexAPI from 'plex-api';

const plex = new PlexAPI({
  hostname: process.env.PLEX_HOST,
  port: Number(process.env.PLEX_PORT) || 32400,
  https: false,
  token: process.env.PLEX_TOKEN,
});

type Section = {
  key: string;
  title: string;
  type: string;
};

type Part = {
  key: string;
};

type MetadataItem = {
  ratingKey: string;
  title: string;
  summary: string;
  thumb: string;
  art?: string;
  backdrop?: string;
  duration?: number;
  type: string;
  [key: string]: any;
};

export default class PlexClient {
  async getSections(): Promise<Section[]> {
    const result = await plex.query('/library/sections');
    // Handles LibraryContainer.Directory[]
    return result.MediaContainer.Directory.map((d: any) => ({
      key: d.key, title: d.title, type: d.type,
    }));
  }

  async getItemsInSection(sectionKey: string): Promise<MetadataItem[]> {
    const result = await plex.query(`/library/sections/${sectionKey}/all`);
    return (result.MediaContainer.Metadata || []).map((item: any) => ({
      ratingKey: item.ratingKey,
      title: item.title,
      summary: item.summary,
      thumb: item.thumb,
      art: item.art,
      backdrop: item.backdrop,
      duration: item.duration,
      type: item.type,
    }));
  }

  async getMetadata(ratingKey: string): Promise<MetadataItem | null> {
    const result = await plex.query({ uri: `/library/metadata/${ratingKey}` });
    const md = result.MediaContainer.Metadata?.[0];
    if (!md) return null;
    return {
      ratingKey: md.ratingKey,
      title: md.title,
      summary: md.summary,
      thumb: md.thumb,
      art: md.art,
      backdrop: md.backdrop,
      duration: md.duration,
      type: md.type,
    };
  }

  /**
   * Returns direct-play stream URL for the given item.
   * Finds the first Media.Part and constructs a direct URL.
   */
  async getStreamUrl(ratingKey: string): Promise<{ url: string } | null> {
    const result = await plex.query({ uri: `/library/metadata/${ratingKey}` });
    const md = result.MediaContainer.Metadata?.[0];
    if (!md || !md.Media || !md.Media[0]?.Part || !md.Media[0].Part[0]?.key) return null;
    const part: Part = md.Media[0].Part[0];
    // http(s)://host:port{part.key}?X-Plex-Token=...
    const proto = 'http';
    const host = process.env.PLEX_HOST;
    const port = process.env.PLEX_PORT;
    const token = process.env.PLEX_TOKEN;
    const url = `${proto}://${host}:${port}${part.key}?X-Plex-Token=${token}`;
    return { url };
  }
}