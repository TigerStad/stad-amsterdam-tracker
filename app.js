const LAS_PALMAS = [28.1380, -15.4220];
const SAINT_MARTIN = [18.0672, -63.0923];
const map = L.map('map', {scrollWheelZoom:false}).setView([24,-38], 3);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 10, attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

L.marker(LAS_PALMAS).addTo(map).bindPopup('Las Palmas — departure');
L.marker(SAINT_MARTIN).addTo(map).bindPopup('St Martin — destination');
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
    const marker = L.marker([d.lat,d.lon]).addTo(map);
    marker.bindPopup(`<b>Stad Amsterdam</b><br>${coord(d.lat,d.lon)}<br>Reported: ${fmtDate(d.positionTs)}`);
    const pts = (d.history || []).filter(p => p.lat != null && p.lon != null).map(p => [p.lat,p.lon]);
    if(pts.length) L.polyline(pts,{color:'#f4b860',weight:4}).addTo(map);
    map.fitBounds(L.latLngBounds([LAS_PALMAS,SAINT_MARTIN,[d.lat,d.lon]]).pad(0.12));
  }
  if(d.warning) setText('notice', d.warning);
})
.catch(err => {setText('status','Awaiting AIS data'); setText('notice','The tracker has not received its first successful AIS update yet. '+err.message+'.');});
