import { Router } from 'express';
import PlexClient from '../plex/PlexClient';

const router = Router();
const plex = new PlexClient();

// GET /api/sections
router.get('/sections', async (_req, res) => {
  try {
    const sections = await plex.getSections();
    res.json(sections);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sections/:key/items
router.get('/sections/:key/items', async (req, res) => {
  try {
    const items = await plex.getItemsInSection(req.params.key);
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/items/:ratingKey
router.get('/items/:ratingKey', async (req, res) => {
  try {
    const meta = await plex.getMetadata(req.params.ratingKey);
    if (!meta) return res.status(404).json({ error: 'Not found' });
    res.json(meta);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/items/:ratingKey/stream
router.get('/items/:ratingKey/stream', async (req, res) => {
  try {
    const result = await plex.getStreamUrl(req.params.ratingKey);
    if (!result) return res.status(404).json({ error: 'No stream found' });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;