import { api } from './api';
import { isThursday, prettyDate } from './dates';
import type { Bar } from './types';

/** Sposta un bar a una nuova data; se è occupata propone lo scambio. Per Founder e co-founder. */
export async function moveBar(bars: Bar[], run: (fn: () => Promise<unknown>) => Promise<boolean>, id: string, date: string | null) {
  const bar = bars.find((x) => x.id === id);
  if (!bar || date === bar.scheduled_date) return;
  if (date && !isThursday(date) && !confirm(`${prettyDate(date)} non è un giovedì. Va bene lo stesso?`)) return;
  const other = date ? bars.find((x) => x.id !== id && x.scheduled_date === date) : undefined;
  if (other) {
    if (!confirm(`Il ${prettyDate(date)} c'è già ${other.name}. Scambio le date dei due bar?`)) return;
    await run(async () => {
      await api.updateBar(other.id, { scheduled_date: null });
      await api.updateBar(id, { scheduled_date: date });
      await api.updateBar(other.id, { scheduled_date: bar.scheduled_date });
    });
    return;
  }
  await run(() => api.updateBar(id, { scheduled_date: date }));
}
