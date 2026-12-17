import { useEffect, useRef, useState } from 'react';
import { Mountain, Upload } from 'lucide-react';
import { corners, loadLidar, parseLidar, saveLidar } from './lidarStore';

// LiDAR (laser survey) pictures laid over the base map and under everything drawn. They come from a
// file the farm project makes (data_tools/lidar_layer.py, see the README for what's in it).

const LAYER = 'lidar-layer';
const SETTINGS_KEY = 'maptool-lidar';
const DEFAULTS = { on: true, picture: '', opacity: 60, uncorrected: false };

const readSettings = () => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return DEFAULTS; }
};

export default function LidarLayer({ map, open, onToggle }) {
  const [layer, setLayer] = useState(null);
  const [settings, setSettings] = useState(readSettings);
  const fileRef = useRef(null);
  const set = change => setSettings(s => ({ ...s, ...change }));

  useEffect(() => {
    loadLidar().then(saved => saved && setLayer(now => now || saved)).catch(err => console.warn('No LiDAR kept', err));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
  }, [settings]);

  const picture = layer && (layer.pictures.find(p => p.id === settings.picture) || layer.pictures[0]);
  const shifted = Boolean(settings.uncorrected && layer?.uncorrected);
  const { on, opacity } = settings;

  // The picture and where it lies. Switching base map wipes it, so it's put back whenever it's missing.
  useEffect(() => {
    const m = map.current;
    if (!m || !picture || !on) return;
    const add = () => {
      if (!m.isStyleLoaded() || m.getSource(LAYER)) return;
      m.addSource(LAYER, {
        type: 'image', url: picture.image, coordinates: corners(shifted ? layer.uncorrected : layer.bounds),
      });
      const above = m.getStyle().layers.find(l => l.type !== 'raster');
      m.addLayer({ id: LAYER, type: 'raster', source: LAYER, paint: { 'raster-fade-duration': 0 } }, above?.id);
      m.setPaintProperty(LAYER, 'raster-opacity', readSettings().opacity / 100);
    };
    add();
    m.on('styledata', add);
    m.on('idle', add);
    return () => {
      m.off('styledata', add);
      m.off('idle', add);
      if (m.getLayer(LAYER)) m.removeLayer(LAYER);
      if (m.getSource(LAYER)) m.removeSource(LAYER);
    };
  }, [map, layer, picture, on, shifted]);

  useEffect(() => {
    const m = map.current;
    if (m?.getLayer(LAYER)) m.setPaintProperty(LAYER, 'raster-opacity', opacity / 100);
  }, [map, opacity]);

  const load = e => {
    const file = e.target.files[0];
    e.target.value = null;
    if (!file) return;
    file.text().then(text => {
      const fresh = parseLidar(text);
      setLayer(fresh);
      set({ on: true });
      saveLidar(fresh).catch(err => console.warn('LiDAR not kept for next time', err));
      const b = fresh.bounds, c = map.current.getCenter();
      if (c.lng < b.lon_min || c.lng > b.lon_max || c.lat < b.lat_min || c.lat > b.lat_max) {
        map.current.fitBounds([[b.lon_min, b.lat_min], [b.lon_max, b.lat_max]], { padding: 40 });
      }
    }).catch(err => {
      console.error(err);
      alert('Could not read that file. It should be the farm project\'s data/lidar_layer.json.');
    });
  };

  return (
    <div className="panel-section">
      <button className={`control-btn ${open ? 'active' : ''}`} onClick={onToggle} title="LiDAR">
        <Mountain size={20} />
      </button>
      {open && (
        <div className="dropdown-menu lidar-menu">
          <h3>LiDAR</h3>
          {layer && (
            <>
              <label className="radio-label">
                <input type="checkbox" checked={on} onChange={e => set({ on: e.target.checked })} />
                Show over the map
              </label>
              {layer.pictures.map(p => (
                <label key={p.id} className="radio-label">
                  <input type="radio" name="lidar-picture" checked={p === picture} disabled={!on}
                    onChange={() => set({ picture: p.id })} />
                  {p.name}
                </label>
              ))}
              <label className="lidar-opacity">
                Opacity: {opacity}%
                <input type="range" min="0" max="100" value={opacity} disabled={!on}
                  onChange={e => set({ opacity: Number(e.target.value) })} />
              </label>
              {layer.uncorrected && (
                <label className="radio-label" title="Where the LiDAR used to be put, up to 17 m out at the corners">
                  <input type="checkbox" checked={shifted} disabled={!on}
                    onChange={e => set({ uncorrected: e.target.checked })} />
                  Old position (to compare)
                </label>
              )}
            </>
          )}
          <button className="small-btn" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> {layer ? 'Load a newer LiDAR file' : 'Load LiDAR file'}
          </button>
          <input type="file" ref={fileRef} style={{ display: 'none' }} accept=".json" onChange={load} />
          {layer?.attribution && <p className="help-text muted">{layer.attribution}</p>}
        </div>
      )}
    </div>
  );
}
