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

export const districts = ["Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam", "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode", "Wayanad", "Kannur", "Kasaragod"];
const aliases = { Ernakulam: ["kochi"], Kozhikode: ["calicut"], Malappuram: ["manjeri", "tirur"], Idukki: ["devikulam"], Thiruvananthapuram: ["ananthapuri"], Kannur: ["kannur"] };
export function districtOf(station) {
  const text = `${station.name} ${station.location}`.toLowerCase();
  return districts.find(d => [d.toLowerCase(), ...(aliases[d] || [])].some(word => text.includes(word))) || "";
}
export function reportUrl(repo, kind, station) {
  const title = kind === "report" ? `Broken station: ${station}` : "Station request (Malayalam only): ";
  return `https://github.com/ALBINPRAVEEN/${repo}/issues/new?title=${encodeURIComponent(title)}`;
}
