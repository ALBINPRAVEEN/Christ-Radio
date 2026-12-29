// Six local presets, independent of favorites and history.
export const PRESET_COUNT = 6;
export function normalizePresets(value, stationIds) {
  const known = new Set(stationIds), used = new Set();
  return Array.from({length: PRESET_COUNT}, (_, i) => {
    const id = Array.isArray(value) ? value[i] : null;
    if (!known.has(id) || used.has(id)) return "";
    used.add(id); return id;
  });
}
export function stationShareUrl(stationId, base) {
  const url = new URL(base);
  url.search = ""; url.hash = "";
  url.searchParams.set("station", stationId);
  return url.href;
}
export function createPresets({stations, storageKey, play}) {
  const $ = id => document.getElementById(id);
  const byId = new Map(stations.map(s => [s.id, s]));
  const ids = [...byId.keys()];
  const key = storageKey+"-presets";
  let slots = normalizePresets([], ids), active = "";
  try { slots = normalizePresets(JSON.parse(localStorage.getItem(key)||"[]"), ids); } catch {}
  function button(slot,id) {
    const station = byId.get(id);
    const node=document.createElement("button");
    node.className="preset-button";node.type="button";
    node.setAttribute("aria-label", `Preset ${slot+1}: ${station.name}`);
    node.setAttribute("aria-pressed",String(id===active));node.dataset.preset=id;
    const number=document.createElement("span");number.className="preset-number";number.textContent=slot+1;
    const name=document.createElement("span");name.className="preset-name";name.textContent=station.name;
    node.append(number,name);node.addEventListener("click",()=>play(station,node));return node;
  }
  function render() {
    const count=slots.filter(Boolean).length;
    $("presets-caption").textContent=count ? `${count} of 6 saved · Press 1–6 on your keyboard` : "Pin up to 6 stations for one-tap listening.";
    $("preset-buttons").replaceChildren(...slots.flatMap((id,i)=>id?[button(i,id)]:[]));
  }
  function open(stationId) {
    const draft=[...slots];
    let focus=0;
    if(byId.has(stationId)) {
      focus=draft.indexOf(stationId);
      if(focus<0){focus=draft.indexOf("");if(focus<0)focus=0;draft[focus]=stationId;}
    }
    const sorted=[...stations].sort((a,b)=>a.name.localeCompare(b.name));
    const fields=draft.map((id,i)=>{
      const label=document.createElement("label");label.className="preset-field";
      const title=document.createElement("span");title.textContent=`Slot ${i+1}`;
      const select=document.createElement("select");select.setAttribute("aria-label",`Preset slot ${i+1}`);select.add(new Option("Not assigned",""));
      for(const station of sorted)select.add(new Option(station.name,station.id));
      select.value=id;
      label.append(title,select);return label;
    });
    $("preset-fields").replaceChildren(...fields);
    // Assigning a station to a different slot moves it instead of duplicating.
    const selects=fields.map(field=>field.querySelector("select"));
    selects.forEach(select=>select.addEventListener("change",()=>{if(select.value)selects.filter(s=>s!==select&&s.value===select.value).forEach(s=>s.value="");}));
    $("preset-dialog").showModal();
    selects[focus].focus();
  }
  $("edit-presets").addEventListener("click",()=>open());
  $("cancel-presets").addEventListener("click",()=>$("preset-dialog").close());
  $("preset-form").addEventListener("submit",event=>{
    event.preventDefault();
    slots=normalizePresets([...$("preset-fields").querySelectorAll("select")].map(select=>select.value),ids);
    try{localStorage.setItem(key,JSON.stringify(slots));}catch{}
    $("preset-dialog").close();render();
  });
  render();
  return {
    open,
    select(id){active=id;for(const node of $("preset-buttons").querySelectorAll("button"))node.setAttribute("aria-pressed",String(node.dataset.preset===id));},
    playSlot(slot){const station=byId.get(slots[slot-1]);if(!station)return false;play(station);return true;}
  };
}
