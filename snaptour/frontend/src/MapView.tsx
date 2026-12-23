import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const types: Record<string, string> = { Restaurants: "amenity=restaurant", Cafes: "amenity=cafe",
  Hotels: "tourism=hotel", Cinemas: "amenity=cinema", Attractions: "tourism=attraction",
  Hospitals: "amenity=hospital", Pharmacies: "amenity=pharmacy" };

export default function MapView() {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map>(), layer = useRef(L.layerGroup());
  const [q, setQ] = useState(""), [type, setType] = useState("Restaurants"), [radius, setRadius] = useState(1000);
  const [places, setPlaces] = useState<any[]>([]), [msg, setMsg] = useState("");

  useEffect(() => {
    map.current = L.map(el.current!).setView([12.9716, 77.5946], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(map.current);
    layer.current.addTo(map.current);
    return () => { map.current!.remove(); };
  }, []);

  async function search() {
    const r = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q))).json();
    if (r[0]) map.current!.setView([+r[0].lat, +r[0].lon], 15); else setMsg("Place not found");
  }
  async function nearby() {
    setMsg("Searching…");
    const c = map.current!.getCenter(), [k, v] = types[type].split("=");
    const query = `[out:json][timeout:25];nwr["${k}"="${v}"](around:${radius},${c.lat},${c.lng});out center 40;`;
    try {
      const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: query }) });
      const list = (await r.json()).elements.filter((e: any) => e.tags?.name).map((e: any) => {
        const at = L.latLng(e.lat ?? e.center.lat, e.lon ?? e.center.lon);
        return { id: e.id, name: e.tags.name, at, m: Math.round(c.distanceTo(at)) };
      }).sort((a: any, b: any) => a.m - b.m);
      layer.current.clearLayers();
      list.forEach((p: any) => L.circleMarker(p.at, { radius: 7 }).bindPopup(document.createTextNode(p.name) as any).addTo(layer.current));
      setPlaces(list); setMsg(list.length ? "" : "Nothing found. Try a larger radius.");
    } catch { setMsg("The map data service is busy. Try again shortly."); }
  }
  const locate = () => navigator.geolocation.getCurrentPosition(
    p => map.current!.setView([p.coords.latitude, p.coords.longitude], 15), () => setMsg("Location permission was not given"));

  return <section className="space-y-3">
    <h2 className="text-2xl font-bold">Explore nearby</h2>
    <div className="flex flex-wrap gap-2">
      <input className="field" placeholder="City or place" value={q} onChange={e => setQ(e.target.value)} />
      <button className="btn" onClick={search}>Search place</button>
      <button className="btn" onClick={locate}>Use my location</button>
      <select className="field" value={type} onChange={e => setType(e.target.value)}>{Object.keys(types).map(t => <option key={t}>{t}</option>)}</select>
      <select className="field" value={radius} onChange={e => setRadius(+e.target.value)}>{[500, 1000, 3000, 5000].map(r => <option key={r} value={r}>{r / 1000} km</option>)}</select>
      <button className="btn" onClick={nearby}>Find nearby</button>
    </div>
    <p role="status">{msg}</p>
    <div ref={el} className="h-96 rounded-lg z-0" />
    <ul>{places.map(p => <li key={p.id} className="flex justify-between border-b py-2">
      <span>{p.name} ({p.m} m straight line)</span>
      <a className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${p.at.lat},${p.at.lng}`}>Directions</a>
    </li>)}</ul>
  </section>;
}
