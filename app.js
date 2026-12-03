const LAS_PALMAS = [28.1380, -15.4220];
const SAINT_MARTIN = [18.0672, -63.0923];
const map = L.map('map', {scrollWheelZoom:false}).setView([24,-38], 3);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 10, attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

function makePin(letter, color) {
  return L.divIcon({
    className: '',
    html: `<div style="width:32px;height:32px;border:3px solid white;border-radius:50%;background:${color};color:white;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;box-shadow:0 1px 5px #0008;">${letter}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18]
  });
}

const startIcon = makePin('S', '#dc3545');
const endIcon = makePin('F', '#198754');

const shipIcon = L.divIcon({
  className: '',
  html: `<div style="width:38px;height:38px;border:2px solid white;border-radius:50%;background:#17364a;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 5px #0008;">
    <svg width="29" height="29" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path d="M31 7 V43" stroke="white" stroke-width="2.5" fill="none"/>
      <path d="M31 10 L31 37 L13 37 Z" fill="#ffffff"/>
      <path d="M34 16 L34 37 L52 37 Z" fill="#d9e8ef"/>
      <path d="M29 22 L29 37 L18 37 Z" fill="#ffffff"/>
      <path d="M8 44 Q31 49 56 44 L49 55 L17 55 Z" fill="#ffffff"/>
      <path d="M5 59 Q31 55 59 59" stroke="#8ecae6" stroke-width="2" fill="none"/>
    </svg>
  </div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -20]
});

L.marker(LAS_PALMAS, {icon: startIcon}).addTo(map)
  .bindPopup('Las Palmas — departure');

L.marker(SAINT_MARTIN, {icon: endIcon}).addTo(map)
  .bindPopup('Marigot Bay, Saint Martin — destination');
L.polyline([LAS_PALMAS, SAINT_MARTIN], {color:'#7f9bad',weight:2,dashArray:'7 8'}).addTo(map);

function setText(id, value){document.getElementById(id).textContent = value ?? '—';}
function fmtDate(value){
  if(!value) return '—';
  const d = new Date(value);
  return isNaN(d) ? value : d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC';
}
function coord(lat,lon){return `${Number(lat).toFixed(4)}°, ${Number(lon).toFixed(4)}°`;}

fetch('data/position.json?cache=' + Date.now())
.then(r => {if(!r.ok) throw new Error('Position file unavailable'); return r.json();})
.then(d => {
  setText('status', d.status || 'Position data loaded');
  setText('reported', fmtDate(d.positionTs));
  setText('updated', fmtDate(d.updatedAt));
  setText('speed', d.sog == null ? '—' : Number(d.sog).toFixed(1));
  setText('course', d.cog == null ? '—' : Number(d.cog).toFixed(0));
  setText('sailed', d.distanceSailedNm == null ? '—' : Math.round(d.distanceSailedNm).toLocaleString());
  setText('remaining', d.distanceRemainingNm == null ? '—' : Math.round(d.distanceRemainingNm).toLocaleString());
  setText('position', d.lat == null ? 'No AIS position yet' : coord(d.lat,d.lon));
  setText('destination', d.destination || '—');
  setText('eta', fmtDate(d.eta));
  if(d.lat != null && d.lon != null){
    const marker = L.marker([d.lat,d.lon], {icon: shipIcon}).addTo(map);
    marker.bindPopup(`<b>Stad Amsterdam</b><br>${coord(d.lat,d.lon)}<br>Reported: ${fmtDate(d.positionTs)}`);
    const pts = (d.history || []).filter(p => p.lat != null && p.lon != null).map(p => [p.lat,p.lon]);
    if(pts.length) L.polyline(pts,{color:'#f4b860',weight:4}).addTo(map);
    map.fitBounds(L.latLngBounds([LAS_PALMAS,SAINT_MARTIN,[d.lat,d.lon]]).pad(0.12));
  }
  if(d.warning) setText('notice', d.warning);
})
.catch(err => {setText('status','Awaiting AIS data'); setText('notice','The tracker has not received its first successful AIS update yet. '+err.message+'.');});
