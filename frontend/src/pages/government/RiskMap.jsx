import React, { useEffect, useMemo, useRef, useState } from 'react';
import GovernmentLayout from './components/GovernmentLayout';
import { Panel, EmptyState } from './components/GovernmentPrimitives';
import governmentData from './services/governmentDataService';

const LEAFLET_CSS_URLS = [
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
];
const LEAFLET_JS_URLS = [
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js',
];
const HEAT_JS_URLS = [
  'https://cdn.jsdelivr.net/npm/leaflet.heat@0.2.0/dist/leaflet-heat.js',
  'https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js',
];

const loadScript = (urls, id) => new Promise((resolve, reject) => {
  const existing = document.getElementById(id);
  if (existing?.dataset.loaded === 'true') { resolve(); return; }
  if (existing) existing.remove();
  let index = 0;
  const attempt = () => {
    if (index >= urls.length) { reject(new Error(`Unable to load ${id}`)); return; }
    const script = document.createElement('script');
    script.id = id; script.src = urls[index++]; script.async = true;
    script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
    script.onerror = () => { script.remove(); attempt(); };
    document.body.appendChild(script);
  };
  attempt();
});

const loadStylesheet = (urls, id) => new Promise((resolve) => {
  const existing = document.getElementById(id);
  if (existing) { resolve(); return; }
  let index = 0;
  const attempt = () => {
    if (index >= urls.length) { resolve(); return; }
    const link = document.createElement('link');
    link.id = id; link.rel = 'stylesheet'; link.href = urls[index++];
    link.onload = resolve; link.onerror = () => { link.remove(); attempt(); };
    document.head.appendChild(link);
  };
  attempt();
});

const loadLeaflet = async () => {
  await loadStylesheet(LEAFLET_CSS_URLS, 'jr-leaflet-css');
  await loadScript(LEAFLET_JS_URLS, 'jr-leaflet-js');
  try { await loadScript(HEAT_JS_URLS, 'jr-leaflet-heat-js'); } catch { /* circle markers still provide a useful map fallback */ }
};

const MODES = [
  { value: 'risk', label: 'Overall Risk' },
  { value: 'cases', label: 'Disease Cases' },
  { value: 'mortality', label: 'Mortality' },
  { value: 'vaccination', label: 'Vaccination Gap' },
];

const LEVELS = [
  ['low', 'Low'], ['moderate', 'Moderate'], ['high', 'High'], ['critical', 'Critical'],
];

const heatWeight = (point, mode) => {
  if (mode === 'cases') return Math.max(0.15, Math.min(1, point.cases / Math.max(1, point.cases + 2)));
  if (mode === 'mortality') return Math.max(0.15, Math.min(1, point.mortality / Math.max(1, point.mortality + 2)));
  if (mode === 'vaccination') return Math.max(0.15, Math.min(1, point.vaccinationGap / 100));
  return Math.max(0.15, Math.min(1, point.riskScore / 100));
};

export default function RiskMap() {
  const [points, setPoints] = useState([]);
  const [filters, setFilters] = useState({ diseases: [], species: [], districts: [], blocks: [], villages: [] });
  const [totals, setTotals] = useState({ cases: 0, mortality: 0, vaccinated: 0, eligible: 0, highRisk: 0, vaccinationGap: 0 });
  const [mode, setMode] = useState('risk');
  const [disease, setDisease] = useState('');
  const [species, setSpecies] = useState('');
  const [risk, setRisk] = useState('');
  const [days, setDays] = useState('30');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const layerRef = useRef(null);
  const heatRef = useRef(null);
  const markerLayerRef = useRef(null);

  const query = useMemo(() => ({ mode, disease, species, risk, days }), [mode, disease, species, risk, days]);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    governmentData.riskMap(query).then((data) => {
      if (!active) return;
      setPoints(data.points || []); setFilters(data.filters || { diseases: [], species: [], districts: [], blocks: [], villages: [] }); setTotals(data.totals || {});
    }).catch((e) => { if (active) { setError(e?.message || 'Unable to load map data.'); setPoints([]); } }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then(() => {
      if (cancelled || !mapRef.current || mapInstance.current || !window.L) return;
      const L = window.L;
      mapInstance.current = L.map(mapRef.current, { zoomControl: true, minZoom: 4, maxZoom: 16, maxBounds: [[5.5, 66], [37.5, 99.5]], maxBoundsViscosity: 0.75 }).setView([22.9734, 78.6569], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19, crossOrigin: true }).addTo(mapInstance.current);
      window.setTimeout(() => mapInstance.current?.invalidateSize(), 100);
      window.setTimeout(() => mapInstance.current?.invalidateSize(), 500);
      layerRef.current = L.layerGroup().addTo(mapInstance.current);
      heatRef.current = L.layerGroup().addTo(mapInstance.current);
      markerLayerRef.current = L.layerGroup().addTo(mapInstance.current);
    }).catch(() => setError('Map library could not be loaded. Check the internet connection.'));
    return () => { cancelled = true; if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; } };
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !window.L) return;
    const L = window.L;
    layerRef.current?.clearLayers(); heatRef.current?.clearLayers(); markerLayerRef.current?.clearLayers();
    const heatPoints = points.map((p) => [p.latitude, p.longitude, heatWeight(p, mode)]);
    if (heatPoints.length && L.heatLayer) {
      const gradient = { 0.05: '#16a34a', 0.30: '#84cc16', 0.50: '#facc15', 0.70: '#f97316', 0.86: '#ef4444', 1: '#b91c1c' };
      L.heatLayer(heatPoints, { radius: 52, blur: 38, maxZoom: 12, max: 1, minOpacity: 0.42, gradient }).addTo(heatRef.current);
    }
    points.forEach((p) => {
      const radius = mode === 'risk' ? 9 + Math.min(16, p.riskScore / 6) : 8 + Math.min(16, heatWeight(p, mode) * 16);
      const marker = L.circleMarker([p.latitude, p.longitude], { radius, weight: 2, fillOpacity: 0.72, color: '#ffffff', fillColor: p.level === 'critical' ? '#dc2626' : p.level === 'high' ? '#f97316' : p.level === 'moderate' ? '#facc15' : '#16a34a' });
      marker.bindPopup(`<div class="jr-map-popup"><strong>${p.label}</strong><br/>Risk: ${p.level.toUpperCase()} (${p.riskScore}/100)<br/>Cases: ${p.cases}<br/>Mortality: ${p.mortality}<br/>Vaccination gap: ${p.vaccinationGap}%<br/>Top signal: ${p.topDisease}</div>`);
      marker.addTo(markerLayerRef.current);
    });
    if (points.length > 1) {
      const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude]));
      mapInstance.current.fitBounds(bounds.pad(0.28), { maxZoom: 9, animate: false });
    } else if (points.length === 1) {
      mapInstance.current.setView([22.9734, 78.6569], 5, { animate: false });
    } else {
      mapInstance.current.setView([22.9734, 78.6569], 5, { animate: false });
    }
    window.setTimeout(() => mapInstance.current?.invalidateSize(), 100);
    window.setTimeout(() => mapInstance.current?.invalidateSize(), 400);
  }, [points, mode]);

  const resetFilters = () => { setDisease(''); setSpecies(''); setRisk(''); setDays('30'); };
  const hasData = points.length > 0;

  return (
    <GovernmentLayout title="Geospatial Risk Map & Heat Map" subtitle="Explore disease, mortality, vaccination gaps and overall risk by geographic area.">
      <Panel title="Map controls">
        <div className="gov-map-controls">
          <label>Map view<select value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
          <label>Disease<select value={disease} onChange={(e) => setDisease(e.target.value)}><option value="">All diseases</option>{filters.diseases.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
          <label>Species<select value={species} onChange={(e) => setSpecies(e.target.value)}><option value="">All species</option>{filters.species.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
          <label>Risk<select value={risk} onChange={(e) => setRisk(e.target.value)}><option value="">All levels</option>{LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Period<select value={days} onChange={(e) => setDays(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option><option value="0">All available</option></select></label>
          <button className="gov-map-reset" type="button" onClick={resetFilters}>Reset</button>
        </div>
      </Panel>

      <div className="gov-map-kpis">
        <div><strong>{totals.cases ?? 0}</strong><span>Cases</span></div>
        <div><strong>{totals.mortality ?? 0}</strong><span>Mortality</span></div>
        <div><strong>{totals.highRisk ?? 0}</strong><span>High-risk areas</span></div>
        <div><strong>{totals.vaccinationGap ?? 0}%</strong><span>Vaccination gap</span></div>
      </div>

      <Panel title="Live geographic surveillance">
        <div className="gov-legend gov-legend-map">
          <span className="low">Low</span><span className="moderate">Moderate</span><span className="high">High</span><span className="critical">Critical</span>
          <small>{MODES.find((x) => x.value === mode)?.label} intensity</small>
        </div>
        <div className="gov-map-wrap">
          <div ref={mapRef} className="gov-map-real" />
          {loading && <div className="gov-map-overlay">Loading geographic data…</div>}
          {!loading && error && <div className="gov-map-overlay"><EmptyState title="Map unavailable" text={error} /></div>}
          {!loading && !error && !hasData && <div className="gov-map-overlay"><EmptyState title="No located surveillance data" text="Location-bearing records will appear here when cases, mortality or vaccination data have usable coordinates." /></div>}
        </div>
        {hasData && <div className="gov-map-note">Showing {points.length} located area{points.length === 1 ? '' : 's'}. Click a hotspot for cases, mortality, vaccination gap and risk details.</div>}
      </Panel>
    </GovernmentLayout>
  );
}
