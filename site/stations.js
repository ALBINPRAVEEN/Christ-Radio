import { discovered, backups, availability } from "./discovered.js";
export function generatedArtworkPath(id) {
  if (!/^[a-z0-9-]{1,96}$/.test(id)) throw new Error("Invalid station artwork ID");
  return `./logos/generated/${id}.png`;
}
export const stations = [
  {
    "id": "ephphatha",
    "name": "Ephphatha Radio",
    "language": "Malayalam",
    "location": "Archdiocese of Thalassery",
    "category": "prayer",
    "type": "Prayer & teaching",
    "color": "rose",
    "url": "https://ephphatharadio.com/",
    "stream": "https://ephphatha.radioca.st/stream?type=http&nocache=15206",
    "logo": "./logos/ephphatha.webp",
    "nameMl": "എഫാത്ത റേഡിയോ"
  },
  {
    "id": "mcn",
    "name": "Malayalam Christian Network",
    "language": "Malayalam",
    "location": "Online ministry",
    "category": "worship",
    "type": "Gospel & worship",
    "color": "blue",
    "url": "https://www.malayalamchristiannetwork.com/mcn-sing-off/",
    "stream": "https://s2.radio.co/sf61790a26/listen",
    "logo": "./logos/mcn.webp",
    "nameMl": "മലയാളം ക്രിസ്ത്യൻ നെറ്റ്‌വർക്ക്"
  },
  {
    "id": "psalms",
    "name": "Psalms Radio",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "worship",
    "type": "Gospel & worship",
    "color": "teal",
    "url": "https://www.psalmsradio.com/",
    "stream": "https://s2.citrus3.com:8046/stream",
    "logo": "./logos/generated/psalms.png",
    "nameMl": "സങ്കീർത്തനം റേഡിയോ"
  },
  {
    "id": "angelos",
    "name": "Radio Angelos",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "worship",
    "type": "Gospel & worship",
    "color": "mango",
    "url": "https://radioangelos.org/",
    "stream": "https://stream.zeno.fm/cqooi7mfoixvv",
    "logo": "./logos/angelos.webp",
    "nameMl": "റേഡിയോ ആഞ്ചലോസ്"
  },
  {
    "id": "dvn",
    "name": "DVN Radio",
    "language": "Malayalam",
    "location": "Divine Vision Network",
    "category": "prayer",
    "type": "Prayer & teaching",
    "color": "rose",
    "url": "https://www.dvnradio.com/",
    "stream": "https://ice31.securenetsystems.net/DVN",
    "logo": "./logos/generated/dvn.png",
    "nameMl": "ഡി.വി.എൻ റേഡിയോ"
  },
  {
    "id": "world",
    "name": "World to World Radio",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "prayer",
    "type": "Prayer & teaching",
    "color": "blue",
    "url": "https://radioindia.org/world-malayalam/",
    "stream": "https://streaming.radio.co/s4f2cc35de/listen",
    "logo": "./logos/world.webp",
    "nameMl": "വേൾഡ് ടു വേൾഡ് റേഡിയോ"
  },
  {
    "id": "mary-matha-radio",
    "name": "Mary Matha Radio",
    "location": "Kerala, India",
    "type": "Prayer & teaching",
    "stream": "https://stream.zeno.fm/g5ay9q4dgrruv",
    "color": "mango",
    "language": "Malayalam",
    "category": "prayer",
    "logo": "./logos/generated/mary-matha-radio.png",
    "nameMl": "മേരി മാതാ റേഡിയോ"
  }
];
// Stations and backup streams added through the discovery pull request.
for (const s of discovered) if (!stations.some(x => x.id === s.id)) stations.push({ nameMl: s.name, color: "teal",  category: "worship", type: "Christian radio", language: "Malayalam", ...s, logo: generatedArtworkPath(s.id) });
for (const s of stations) if (backups[s.id]) s.backups = backups[s.id];

// Preserve catalogue records for discovery and recovery, but expose only available stations to the player.
export const playableStations = stations.filter(s=>!availability[s.id]?.hidden).map(s=>{
  const state=availability[s.id] || {};
  if(!state.preferred) return s;
  const sources=[...new Set([s.stream,...(s.backups||[])])].filter(url=>url!==state.preferred && !(state.blocked||[]).includes(url));
  return {...s,stream:state.preferred,backups:sources};
});

export function filterStations(items, query, filter, favorites, recent = [], language = "all", sort = "featured") {
  const term = query.trim().toLowerCase();
  const result = items.filter(station => {
    const matches = filter === "all" || (filter === "favorites" ? favorites.includes(station.id) : filter === "recent" ? recent.includes(station.id) : station.category === filter);
    return matches && (language === "all" || station.language === language) && [station.name, station.nameMl, station.language, station.location, station.type].join(" ").toLowerCase().includes(term);
  });
  if (sort === "name") result.sort((a,b) => a.name.localeCompare(b.name));
  else if (sort === "saved") result.sort((a,b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));
  else if (sort === "recently" || filter === "recent") result.sort((a,b) => (recent.includes(a.id) ? recent.indexOf(a.id) : Infinity) - (recent.includes(b.id) ? recent.indexOf(b.id) : Infinity));
  return result;
}
