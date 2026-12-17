// The LiDAR file last loaded, kept in this browser (IndexedDB: it's too big for local storage).
const DB = 'maptool', STORE = 'files', KEY = 'lidar-layer';

const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const run = async (mode, act) => {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = act(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

export const loadLidar = () => run('readonly', s => s.get(KEY));
export const saveLidar = layer => run('readwrite', s => s.put(layer, KEY));

const BOUNDS = ['lon_min', 'lon_max', 'lat_min', 'lat_max'];
const isBounds = b => b && BOUNDS.every(k => Number.isFinite(b[k]));

// Reads the text of a LiDAR file; throws if it isn't one.
export function parseLidar(text) {
  const layer = JSON.parse(text);
  if (layer?.kind !== 'lidar-layer' || !isBounds(layer.bounds) || !layer.pictures?.length ||
      !layer.pictures.every(p => p.id && p.name && /^data:image\//.test(p.image))) {
    throw new Error('Not a LiDAR layer file');
  }
  if (!isBounds(layer.uncorrected)) delete layer.uncorrected;
  return layer;
}

// Corners in the order MapLibre wants them: clockwise from the north-west.
export const corners = b => [
  [b.lon_min, b.lat_max], [b.lon_max, b.lat_max], [b.lon_max, b.lat_min], [b.lon_min, b.lat_min],
];
