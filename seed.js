import bcrypt from 'bcryptjs';
import { init, run, get } from './src/db.js';

async function seed() {
  await init();

  // Admin user
  const adminEmail = 'admin@example.com';
  const existing = await get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existing) {
    const hash = await bcrypt.hash('admin123', 10);
    await run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
      'Admin',
      adminEmail,
      hash,
      'admin'
    ]);
    console.log('Admin user created: admin@example.com / admin123');
  } else {
    console.log('Admin already exists');
  }

  // Sample course
  await run(`INSERT INTO courses (title, subject, description) VALUES (?, ?, ?)`, [
    'Algebra Basics',
    'Math',
    'Learn foundational algebra concepts with lessons and practice exercises.'
  ]);
  const courseId = (await get('SELECT id FROM courses WHERE title = ?', ['Algebra Basics'])).id;

  // Lessons
  await run(`INSERT INTO lessons (course_id, title, content, video_url, position) VALUES (?, ?, ?, ?, ?)`, [
    courseId,
    'Variables and Expressions',
    `
      <h2>Variables and Expressions</h2>
      <p>Variables are symbols that represent numbers. Expressions are combinations of numbers, variables, and operations.</p>
      <p>Example: 3x + 5</p>
    `,
    'https://www.youtube.com/embed/ukgG9SX7X5g',
    1
  ]);
  await run(`INSERT INTO lessons (course_id, title, content, video_url, position) VALUES (?, ?, ?, ?, ?)`, [
    courseId,
    'Solving Simple Equations',
    `
      <h2>Solving Simple Equations</h2>
      <p>To solve x + 3 = 7, subtract 3 from both sides: x = 4.</p>
    `,
    null,
    2
  ]);

  const lesson1 = await get('SELECT id FROM lessons WHERE title = ?', ['Variables and Expressions']);
  const lesson2 = await get('SELECT id FROM lessons WHERE title = ?', ['Solving Simple Equations']);

  // Exercises for lesson 1
  await run(
    `INSERT INTO exercises (lesson_id, prompt, type, choices, correct_answer) VALUES (?, ?, ?, ?, ?)`,
    [
      lesson1.id,
      'In the expression 4x + 2, what is the coefficient of x?',
      'multiple_choice',
      JSON.stringify(['2', '3', '4', '6']),
      '4'
    ]
  );
  await run(
    `INSERT INTO exercises (lesson_id, prompt, type, choices, correct_answer) VALUES (?, ?, ?, ?, ?)`,
    [lesson1.id, 'What does the variable x represent?', 'short_answer', null, 'a number']
  );

  // Exercises for lesson 2
  await run(
    `INSERT INTO exercises (lesson_id, prompt, type, choices, correct_answer) VALUES (?, ?, ?, ?, ?)`,
    [lesson2.id, 'Solve: x + 3 = 7. What is x?', 'numeric', null, '4']
  );
  await run(
    `INSERT INTO exercises (lesson_id, prompt, type, choices, correct_answer) VALUES (?, ?, ?, ?, ?)`,
    [
      lesson2.id,
      'Solve: 2x = 10. What is x?',
      'multiple_choice',
      JSON.stringify(['2', '4', '5', '6']),
      '5'
    ]
  );

  console.log('Seed complete.');
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});