import express from 'express';
import session from 'express-session';
import bodyParser from 'body-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import SQLiteStoreFactory from 'connect-sqlite3';
import { db, run, get, all, init } from './db.js';
import { calculateNewStreak, toDateStr } from './gamification.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

export function createApp() {
  const app = express();

  // Middleware
  app.use(morgan('dev'));
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));

  const SQLiteStore = SQLiteStoreFactory(session);
  app.use(
    session({
      store: new SQLiteStore({
        db: 'sessions.sqlite',
        dir: path.join(rootDir, 'data')
      }),
      secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        maxAge: 1000 * 60 * 60 * 24 * 7
      }
    })
  );

  // Passport (Google OAuth)
  app.use(passport.initialize());
  app.use(passport.session());

  passport.serializeUser((user, done) => done(null, user));
  passport.deserializeUser((obj, done) => done(null, obj));

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback'
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const provider = 'google';
            const oauthId = profile.id;
            let user = await get('SELECT id, name, email, role FROM users WHERE oauth_provider = ? AND oauth_id = ?', [
              provider,
              oauthId
            ]);
            if (!user) {
              const email = (profile.emails?.[0]?.value || '').toLowerCase();
              const existing = email ? await get('SELECT id, name, email, role FROM users WHERE email = ?', [email]) : null;
              if (existing) {
                await run('UPDATE users SET oauth_provider=?, oauth_id=? WHERE id=?', [provider, oauthId, existing.id]);
                user = existing;
              } else {
                const name = profile.displayName || 'User';
                const result = await run(
                  'INSERT INTO users (name, email, password_hash, role, oauth_provider, oauth_id) VALUES (?, ?, NULL, ?, ?, ?)',
                  [name, email || `${oauthId}@google.local`, 'student', provider, oauthId]
                );
                user = { id: result.lastID, name, email, role: 'student' };
              }
            }
            done(null, user);
          } catch (err) {
            done(err);
          }
        }
      )
    );

    app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
    app.get(
      '/auth/google/callback',
      passport.authenticate('google', { failureRedirect: '/login' }),
      (req, res) => {
        req.session.user = req.user;
        res.redirect('/dashboard');
      }
    );
  }

  // Static
  app.use(express.static(path.join(rootDir, 'public')));

  // Helpers
  function requireAuth(req, res, next) {
    if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
    next();
  }
  function requireAdmin(req, res, next) {
    if (!req.session.user || req.session.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    next();
  }

  // Auth API
  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });
    try {
      const existing = await get('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
      if (existing) return res.status(400).json({ error: 'Email already registered' });
      const hash = await bcrypt.hash(password, 10);
      const result = await run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
        name,
        email.toLowerCase(),
        hash,
        'student'
      ]);
      const user = { id: result.lastID, name, email: email.toLowerCase(), role: 'student' };
      req.session.user = user;
      res.json({ user });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
    try {
      const row = await get('SELECT id, name, email, password_hash, role FROM users WHERE email = ?', [email.toLowerCase()]);
      if (!row) return res.status(400).json({ error: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, row.password_hash);
      if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
      const user = { id: row.id, name: row.name, email: row.email, role: row.role };
      req.session.user = user;
      res.json({ user });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: req.session.user || null });
  });

  // Public content
  app.get('/api/courses', async (req, res) => {
    try {
      const courses = await all(
        `SELECT c.*, 
                (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lessons_count
         FROM courses c
         ORDER BY c.created_at DESC`
      );
      res.json({ courses });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch courses' });
    }
  });

  app.get('/api/courses/:courseId', async (req, res) => {
    const { courseId } = req.params;
    try {
      const course = await get('SELECT * FROM courses WHERE id = ?', [courseId]);
      if (!course) return res.status(404).json({ error: 'Not found' });
      const lessons = await all('SELECT * FROM lessons WHERE course_id = ? ORDER BY position ASC', [courseId]);
      res.json({ course, lessons });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch course' });
    }
  });

  app.get('/api/lessons/:lessonId', async (req, res) => {
    const { lessonId } = req.params;
    try {
      const lesson = await get('SELECT * FROM lessons WHERE id = ?', [lessonId]);
      if (!lesson) return res.status(404).json({ error: 'Not found' });
      const exercises = await all('SELECT * FROM exercises WHERE lesson_id = ? ORDER BY id ASC', [lessonId]);
      res.json({ lesson, exercises });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch lesson' });
    }
  });

  // Submissions + gamification
  app.post('/api/exercises/:exerciseId/submit', requireAuth, async (req, res) => {
    const { exerciseId } = req.params;
    const { answer } = req.body;
    try {
      const exercise = await get('SELECT * FROM exercises WHERE id = ?', [exerciseId]);
      if (!exercise) return res.status(404).json({ error: 'Exercise not found' });

      let isCorrect = false;
      if (exercise.type === 'multiple_choice') {
        isCorrect = String(answer).trim() === String(exercise.correct_answer).trim();
      } else if (exercise.type === 'short_answer') {
        isCorrect = String(answer).trim().toLowerCase() === String(exercise.correct_answer).trim().toLowerCase();
      } else if (exercise.type === 'numeric') {
        isCorrect = Number(answer) === Number(exercise.correct_answer);
      }

      await run(
        'INSERT INTO submissions (user_id, exercise_id, answer, is_correct) VALUES (?, ?, ?, ?)',
        [req.session.user.id, exerciseId, String(answer ?? ''), isCorrect ? 1 : 0]
      );

      // Progress check
      const lessonExercises = await all('SELECT id FROM exercises WHERE lesson_id = ?', [exercise.lesson_id]);
      const correctIds = await all(
        `SELECT DISTINCT exercise_id FROM submissions 
         WHERE user_id = ? AND is_correct = 1 AND exercise_id IN (${
           lessonExercises.map(() => '?').join(',') || 'NULL'
         })`,
        [req.session.user.id, ...lessonExercises.map((e) => e.id)]
      );

      const allCorrect = lessonExercises.length > 0 && correctIds.length === lessonExercises.length;
      if (allCorrect) {
        await run(
          `INSERT INTO progress (user_id, lesson_id, status, completed_at)
           VALUES (?, ?, 'completed', CURRENT_TIMESTAMP)
           ON CONFLICT(user_id, lesson_id) DO UPDATE SET status='completed', completed_at=CURRENT_TIMESTAMP`,
          [req.session.user.id, exercise.lesson_id]
        );
        const existingBadge = await get(
          `SELECT id FROM badges WHERE user_id = ? AND badge = ?`,
          [req.session.user.id, `Lesson Master: ${exercise.lesson_id}`]
        );
        if (!existingBadge) {
          await run(`INSERT INTO badges (user_id, badge) VALUES (?, ?)`, [
            req.session.user.id,
            `Lesson Master: ${exercise.lesson_id}`
          ]);
        }
      }

      // Points/streak
      if (isCorrect) {
        await run(
          `INSERT INTO user_stats (user_id, points, streak_count, last_active_date)
           VALUES (?, 0, 0, NULL)
           ON CONFLICT(user_id) DO NOTHING`,
          [req.session.user.id]
        ).catch(() => {});
        const stats = await get('SELECT points, streak_count, last_active_date FROM user_stats WHERE user_id = ?', [
          req.session.user.id
        ]);
        const now = new Date();
        const { streak, lastActive } = calculateNewStreak(stats?.last_active_date, now);
        let newPoints = (stats?.points || 0) + 10;
        if (streak === 'increment') {
          await run(
            'UPDATE user_stats SET points = ?, streak_count = streak_count + 1, last_active_date = ? WHERE user_id = ?',
            [newPoints, toDateStr(now), req.session.user.id]
          );
        } else if (streak === null) {
          await run('UPDATE user_stats SET points = ?, last_active_date = ? WHERE user_id = ?', [
            newPoints,
            toDateStr(now),
            req.session.user.id
          ]);
        } else {
          await run('UPDATE user_stats SET points = ?, streak_count = ?, last_active_date = ? WHERE user_id = ?', [
            newPoints,
            streak,
            lastActive,
            req.session.user.id
          ]);
        }
        const hasFirstBadge = await get(
          `SELECT id FROM badges WHERE user_id = ? AND badge = 'First Correct'`,
          [req.session.user.id]
        );
        if (!hasFirstBadge) {
          const anyCorrect = await get(
            `SELECT id FROM submissions WHERE user_id = ? AND is_correct = 1 LIMIT 1`,
            [req.session.user.id]
          );
          if (anyCorrect) await run(`INSERT INTO badges (user_id, badge) VALUES (?, 'First Correct')`, [req.session.user.id]);
        }
      }

      res.json({ correct: isCorrect });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Submission failed' });
    }
  });

  // Progress + stats + leaderboard
  app.get('/api/me/progress', requireAuth, async (req, res) => {
    try {
      const progress = await all(
        `SELECT p.lesson_id, p.status, p.completed_at, l.title as lesson_title, c.title as course_title
         FROM progress p
         JOIN lessons l ON l.id = p.lesson_id
         JOIN courses c ON c.id = l.course_id
         WHERE p.user_id = ?
         ORDER BY p.completed_at DESC`,
        [req.session.user.id]
      );
      res.json({ progress });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch progress' });
    }
  });

  app.get('/api/me/stats', requireAuth, async (req, res) => {
    try {
      const stats =
        (await get('SELECT points, streak_count, last_active_date FROM user_stats WHERE user_id = ?', [
          req.session.user.id
        ])) || { points: 0, streak_count: 0, last_active_date: null };
      const badges = await all('SELECT badge, awarded_at FROM badges WHERE user_id = ? ORDER BY awarded_at DESC', [
        req.session.user.id
      ]);
      const level = Math.floor((stats.points || 0) / 100) + 1;
      res.json({ stats: { ...stats, level }, badges });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch stats' });
    }
  });

  app.get('/api/leaderboard', async (req, res) => {
    try {
      const rows = await all(
        `SELECT u.id, u.name, IFNULL(s.points,0) as points 
         FROM users u 
         LEFT JOIN user_stats s ON s.user_id = u.id
         ORDER BY points DESC, u.id ASC
         LIMIT 10`
      );
      res.json({ leaderboard: rows });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
  });

  // Admin CRUD
  app.get('/api/admin/courses', requireAdmin, async (req, res) => {
    const rows = await all('SELECT * FROM courses ORDER BY created_at DESC');
    res.json({ courses: rows });
  });

  app.patch('/api/admin/courses/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const { title, subject, description } = req.body;
    await run('UPDATE courses SET title = COALESCE(?, title), subject = ?, description = ? WHERE id = ?', [
      title ?? null,
      subject ?? null,
      description ?? null,
      id
    ]);
    const course = await get('SELECT * FROM courses WHERE id = ?', [id]);
    res.json({ course });
  });

  app.delete('/api/admin/courses/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    await run('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ ok: true });
  });

  app.get('/api/admin/lessons', requireAdmin, async (req, res) => {
    const { course_id } = req.query;
    const rows = await all(
      'SELECT * FROM lessons WHERE (? IS NULL OR course_id = ?) ORDER BY course_id ASC, position ASC',
      [course_id ?? null, course_id ?? null]
    );
    res.json({ lessons: rows });
  });

  app.patch('/api/admin/lessons/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const { title, content, video_url, position } = req.body;
    await run(
      `UPDATE lessons SET 
        title = COALESCE(?, title), 
        content = COALESCE(?, content), 
        video_url = COALESCE(?, video_url),
        position = COALESCE(?, position)
       WHERE id = ?`,
      [title ?? null, content ?? null, video_url ?? null, position ?? null, id]
    );
    const lesson = await get('SELECT * FROM lessons WHERE id = ?', [id]);
    res.json({ lesson });
  });

  app.delete('/api/admin/lessons/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    await run('DELETE FROM lessons WHERE id = ?', [id]);
    res.json({ ok: true });
  });

  app.get('/api/admin/exercises', requireAdmin, async (req, res) => {
    const { lesson_id } = req.query;
    const rows = await all(
      'SELECT * FROM exercises WHERE (? IS NULL OR lesson_id = ?) ORDER BY id ASC',
      [lesson_id ?? null, lesson_id ?? null]
    );
    res.json({ exercises: rows });
  });

  app.delete('/api/admin/exercises/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    await run('DELETE FROM exercises WHERE id = ?', [id]);
    res.json({ ok: true });
  });

  // SPA fallback
  app.get(
    ['/courses', '/course', '/lesson', '/login', '/register', '/dashboard', '/admin'],
    (req, res) => {
      res.sendFile(path.join(rootDir, 'public', 'index.html'));
    }
  );

  return app;
}

export async function initApp() {
  await init();
  return createApp();
}