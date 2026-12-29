export function pickOfDay(stations, date) {
  return stations[Math.floor(date.getTime() / 86400000) % stations.length];
}
export function topStations(stations, counts, limit) {
  return stations.filter(s => counts?.[s.id] > 0).sort((a, b) => counts[b.id] - counts[a.id]).slice(0, limit);
}
export function parseFavorites(text, stations) {
  try {
    const ids = JSON.parse(text);
    return Array.isArray(ids) ? ids.filter(id => stations.some(s => s.id === id)) : [];
  } catch { return []; }
}
export function buildIcs(name, time, url, now) {
  const day = now.toISOString().slice(0, 10).replaceAll("-", "");
  const start = time.replace(":", "") + "00";
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Alby//Radio//EN", "BEGIN:VEVENT",
    `UID:${now.getTime()}@radio`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${start}`, "DURATION:PT30M", "RRULE:FREQ=DAILY",
    `SUMMARY:Listen to ${name}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Radio time", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
