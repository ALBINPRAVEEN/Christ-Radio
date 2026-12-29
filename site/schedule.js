// Add only times a ministry has published. Times are India time, 24-hour "HH:MM".
// Example: { station: "Ephphatha Radio", title: "Rosary", start: "18:00", end: "18:30" }
export const schedule = [];

export function onNow(items, date) {
  const now = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
  return items.filter(p => p.start <= p.end ? now >= p.start && now < p.end : now >= p.start || now < p.end);
}
