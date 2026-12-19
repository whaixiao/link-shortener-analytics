import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillMissingDays } from './timeline.ts';

test('rellena los días vacíos hasta hoy', () => {
  const result = fillMissingDays(
    [
      { date: '2026-01-30', clicks: 2 },
      { date: '2026-02-02', clicks: 5 },
    ],
    new Date('2026-02-03T10:00:00Z'),
  );
  assert.deepEqual(result, [
    { date: '2026-01-30', clicks: 2 },
    { date: '2026-01-31', clicks: 0 },
    { date: '2026-02-01', clicks: 0 },
    { date: '2026-02-02', clicks: 5 },
    { date: '2026-02-03', clicks: 0 },
  ]);
});

test('sin clics devuelve una lista vacía', () => {
  assert.deepEqual(fillMissingDays([]), []);
});
