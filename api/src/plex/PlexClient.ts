/**
 * PlexClient wraps the @lukehagar/plexjs library to provide query helpers for Plex Media Server.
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

import PlexJS from '@lukehagar/plexjs';
import { z } from 'zod';

// Types
type Section = {
  key: string;
  title: string;
  type: string;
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
  plex: any;

  constructor() {
    this.plex = new PlexJS({
      hostname: process.env.PLEX_HOST,
      port: Number(process.env.PLEX_PORT) || 32400,
      token: process.env.PLEX_TOKEN,
      https: false,
    });
  }

  async getSections(): Promise<Section[]> {
    const res = await this.plex.library.sections();
    // The API returns { sections: [ ... ] }
    return res.sections.map((s: any) => ({
      key: String(s.key),
      title: s.title,
      type: s.type,
    }));
  }

  async getItemsInSection(sectionKey: string): Promise<MetadataItem[]> {
    const res = await this.plex.library.all(sectionKey);
    // The API returns { items: [ ... ] }
    return (res.items || []).map((item: any) => ({
      ratingKey: String(item.ratingKey),
      title: item.title,
      summary: item.summary,
      thumb: item.thumb,
      art: item.art,
      backdrop: item.art, // plexjs doesn't have explicit backdrop, fallback to art
      duration: item.duration,
      type: item.type,
    }));
  }

  async getMetadata(ratingKey: string): Promise<MetadataItem | null> {
    const res = await this.plex.library.metadata(ratingKey);
    const md = res.metadata?.[0];
    if (!md) return null;
    return {
      ratingKey: String(md.ratingKey),
      title: md.title,
      summary: md.summary,
      thumb: md.thumb,
      art: md.art,
      backdrop: md.art,
      duration: md.duration,
      type: md.type,
    };
  }

  async getStreamUrl(ratingKey: string): Promise<{ url: string } | null> {
    // Use the first media part found for direct play
    const res = await this.plex.library.metadata(ratingKey);
    const md = res.metadata?.[0];
    if (!md || !md.Media || !md.Media[0]?.Part || !md.Media[0].Part[0]?.key) return null;
    const part = md.Media[0].Part[0];
    const proto = 'http';
    const host = process.env.PLEX_HOST;
    const port = process.env.PLEX_PORT;
    const token = process.env.PLEX_TOKEN;
    const url = `${proto}://${host}:${port}${part.key}?X-Plex-Token=${token}`;
    return { url };
  }
}