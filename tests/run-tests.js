import assert from 'assert';
import { calculateNewStreak, toDateStr } from '../src/gamification.js';

function testCalculateNewStreak() {
  const today = new Date('2024-01-10T12:00:00Z');
  // No last active -> streak 1
  let r = calculateNewStreak(null, today);
  assert.strictEqual(r.streak, 1);
  assert.strictEqual(r.lastActive, '2024-01-10');

  // Same day -> null change
  r = calculateNewStreak('2024-01-10', today);
  assert.strictEqual(r.streak, null);
  assert.strictEqual(r.lastActive, '2024-01-10');

  // Consecutive day -> increment
  r = calculateNewStreak('2024-01-09', today);
  assert.strictEqual(r.streak, 'increment');

  // Gap -> reset to 1
  r = calculateNewStreak('2024-01-01', today);
  assert.strictEqual(r.streak, 1);
  assert.strictEqual(r.lastActive, '2024-01-10');

  console.log('calculateNewStreak tests passed.');
}

testCalculateNewStreak();
console.log('All tests passed.');