import type { ClickStat } from '../interfaces/index.ts';

/**
 * Rellena con 0 los días sin clics entre el primer clic y hoy, para que la
 * gráfica muestre el tiempo real y no una línea que salta días vacíos.
 */
export function fillMissingDays(timeline: ClickStat[], today: Date = new Date()): ClickStat[] {
  if (timeline.length === 0) return [];

  const counts = new Map(timeline.map((t) => [t.date, t.clicks]));
  const lastDate = timeline[timeline.length - 1].date;
  const todayKey = today.toISOString().slice(0, 10);
  const end = lastDate > todayKey ? lastDate : todayKey;

  const result: ClickStat[] = [];
  const day = new Date(`${timeline[0].date}T00:00:00Z`);
  for (;;) {
    const key = day.toISOString().slice(0, 10);
    result.push({ date: key, clicks: counts.get(key) ?? 0 });
    if (key >= end) return result;
    day.setUTCDate(day.getUTCDate() + 1);
  }
}
