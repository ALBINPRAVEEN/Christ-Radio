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
    "logo": "./logos/ephphatha.webp"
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
    "logo": "./logos/mcn.webp"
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
    "logo": "./logos/default.webp"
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
    "logo": "./logos/angelos.webp"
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
    "logo": "./logos/default.webp"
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
    "logo": "./logos/world.webp"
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
    "logo": "./logos/default.webp"
  }
];

export function filterStations(items, query, filter, favorites, recent = [], language = "all", sort = "featured") {
  const term = query.trim().toLowerCase();
  const result = items.filter(station => {
    const matches = filter === "all" || (filter === "favorites" ? favorites.includes(station.id) : filter === "recent" ? recent.includes(station.id) : station.category === filter);
    return matches && (language === "all" || station.language === language) && [station.name, station.language, station.location, station.type].join(" ").toLowerCase().includes(term);
  });
  if (sort === "name") result.sort((a,b) => a.name.localeCompare(b.name));
  else if (sort === "saved") result.sort((a,b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));
  else if (sort === "recently" || filter === "recent") result.sort((a,b) => (recent.includes(a.id) ? recent.indexOf(a.id) : Infinity) - (recent.includes(b.id) ? recent.indexOf(b.id) : Infinity));
  return result;
}
