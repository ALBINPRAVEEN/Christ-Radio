export const stations = [
  { id: "ephphatha", name: "Ephphatha Radio", language: "Malayalam", location: "Archdiocese of Thalassery", category: "prayer", type: "Prayer & teaching", initials: "E", color: "rose", url: "https://ephphatharadio.com/" },
  { id: "mcn", name: "Malayalam Christian Network", language: "Malayalam", location: "Online ministry", category: "worship", type: "Gospel & worship", initials: "MC", color: "blue", url: "https://www.malayalamchristiannetwork.com/mcn-sing-off/" },
  { id: "wind", name: "Radio Wind", language: "Malayalam", location: "Shalom Media", category: "worship", type: "Gospel & worship", initials: "W", color: "teal", url: "https://www.shalommedia.org/radiowind/" },
  { id: "shalom", name: "Shalom Radio", language: "Malayalam", location: "Shalom Online", category: "prayer", type: "Prayer & teaching", initials: "S", color: "mango", url: "https://shalomonline.net/radio/" },
  { id: "jesuscoming", name: "Jesus Coming FM", language: "Multilingual", location: "Voice of Wilderness Ministries", category: "worship", type: "Gospel & worship", initials: "JC", color: "rose", url: "https://www.jesuscomingfm.com/" },
  { id: "maria", name: "Radio Maria India", language: "Malayalam", location: "Diocese of Cochin", category: "prayer", type: "Prayer & teaching", initials: "RM", color: "blue", url: "https://dioceseofcochin.org/radio-maria" }
];

export function filterStations(items, query, filter, favorites) {
  const term = query.trim().toLowerCase();
  return items.filter(station => {
    const inCategory = filter === "all" || (filter === "favorites" ? favorites.includes(station.id) : station.category === filter);
    return inCategory && [station.name, station.language, station.location, station.type].join(" ").toLowerCase().includes(term);
  });
}
