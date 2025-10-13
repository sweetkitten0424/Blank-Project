// Minimal Khan Academy clone server
// Stack: Express + SQLite + Sessions, serving a simple frontend from /public

import express from 'express';
import session from 'express-session';
import bodyParser from 'body-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { db, run, get, all, init } from './src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true behind HTTPS/Proxy
      maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    }
  })
);

// Serve static
app.use(express.static(path.join(__dirname, 'public')));

// Helpers
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// Auth routes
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
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.session.user || null });
});

// Courses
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

// Lessons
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

// Exercise submission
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

    // Update progress: mark lesson completed if all exercises correct at least once
    const lessonExercises = await all('SELECT id FROM exercises WHERE lesson_id = ?', [exercise.lesson_id]);
    const correctIds = await all(
      `SELECT DISTINCT exercise_id FROM submissions 
       WHERE user_id = ? AND is_correct = 1 AND exercise_id IN (${lessonExercises.map(() => '?').join(',') || 'NULL'})`,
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
    }

    res.json({ correct: isCorrect });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Submission failed' });
  }
});

// Progress endpoints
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

// Admin minimal CRUD (create course, lesson, exercise) - simplistic auth check
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

app.post('/api/admin/courses', requireAdmin, async (req, res) => {
  const { title, subject, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Missing title' });
  const result = await run(
    'INSERT INTO courses (title, subject, description) VALUES (?, ?, ?)',
    [title, subject || null, description || null]
  );
  const course = await get('SELECT * FROM courses WHERE id = ?', [result.lastID]);
  res.json({ course });
});

app.post('/api/admin/lessons', requireAdmin, async (req, res) => {
  const { course_id, title, content, position } = req.body;
  if (!course_id || !title) return res.status(400).json({ error: 'Missing fields' });
  const result = await run(
    'INSERT INTO lessons (course_id, title, content, position) VALUES (?, ?, ?, ?)',
    [course_id, title, content || '', position || 1]
  );
  const lesson = await get('SELECT * FROM lessons WHERE id = ?', [result.lastID]);
  res.json({ lesson });
});

app.post('/api/admin/exercises', requireAdmin, async (req, res) => {
  const { lesson_id, prompt, type, choices, correct_answer } = req.body;
  if (!lesson_id || !prompt || !type) return res.status(400).json({ error: 'Missing fields' });
  const result = await run(
    'INSERT INTO exercises (lesson_id, prompt, type, choices, correct_answer) VALUES (?, ?, ?, ?, ?)',
    [lesson_id, prompt, type, choices ? JSON.stringify(choices) : null, String(correct_answer ?? '')]
  );
  const exercise = await get('SELECT * FROM exercises WHERE id = ?', [result.lastID]);
  res.json({ exercise });
});

// Fallback to index.html for simple navigation pages
app.get(['/courses', '/course', '/lesson', '/login', '/register', '/dashboard'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Boot
const PORT = process.env.PORT || 3000;
init().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});