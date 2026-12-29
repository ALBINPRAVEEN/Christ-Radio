export const stations = [
  {
    "id": "ephphatha",
    "name": "Ephphatha Radio",
    "language": "Malayalam",
    "location": "Archdiocese of Thalassery",
    "category": "prayer",
    "type": "Prayer & teaching",
    "initials": "E",
    "color": "rose",
    "url": "https://ephphatharadio.com/",
    "stream": "https://ephphatha.radioca.st/stream?type=http&nocache=15206"
  },
  {
    "id": "mcn",
    "name": "Malayalam Christian Network",
    "language": "Malayalam",
    "location": "Online ministry",
    "category": "worship",
    "type": "Gospel & worship",
    "initials": "MC",
    "color": "blue",
    "url": "https://www.malayalamchristiannetwork.com/mcn-sing-off/",
    "stream": "https://s2.radio.co/sf61790a26/listen"
  },
  {
    "id": "psalms",
    "name": "Psalms Radio",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "worship",
    "type": "Gospel & worship",
    "initials": "P",
    "color": "teal",
    "url": "https://www.psalmsradio.com/",
    "stream": "https://s2.citrus3.com:8046/stream"
  },
  {
    "id": "angelos",
    "name": "Radio Angelos",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "worship",
    "type": "Gospel & worship",
    "initials": "A",
    "color": "mango",
    "url": "https://radioangelos.org/",
    "stream": "https://stream.zeno.fm/cqooi7mfoixvv"
  },
  {
    "id": "dvn",
    "name": "DVN Radio",
    "language": "Malayalam",
    "location": "Divine Vision Network",
    "category": "prayer",
    "type": "Prayer & teaching",
    "initials": "DV",
    "color": "rose",
    "url": "https://www.dvnradio.com/",
    "stream": "https://ice31.securenetsystems.net/DVN"
  },
  {
    "id": "world",
    "name": "World to World Radio",
    "language": "Malayalam",
    "location": "Online Christian radio",
    "category": "prayer",
    "type": "Prayer & teaching",
    "initials": "W",
    "color": "blue",
    "url": "https://radioindia.org/world-malayalam/",
    "stream": "https://streaming.radio.co/s4f2cc35de/listen"
  }
];

export function filterStations(items, query, filter, favorites) {
  const term = query.trim().toLowerCase();
  return items.filter(station => {
    const inCategory = filter === "all" || (filter === "favorites" ? favorites.includes(station.id) : station.category === filter);
    return inCategory && [station.name, station.language, station.location, station.type].join(" ").toLowerCase().includes(term);
  });
}
