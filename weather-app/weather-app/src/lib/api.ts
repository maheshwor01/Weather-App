import type { Air, Bundle, Place, Weather } from '../types';

const cacheKey = (p: Place) => `wx:data:${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Weather service returned an error (${r.status}).`);
  return (await r.json()) as T;
}

const CURRENT = 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
const HOURLY = 'temperature_2m,precipitation_probability,precipitation,wind_speed_10m,relative_humidity_2m,weather_code,visibility,uv_index,pressure_msl';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max';

/** Always fetches metric units; conversion happens in the UI so the cache is unit-independent. */
export async function loadWeather(p: Place): Promise<Bundle> {
  const q = `latitude=${p.lat}&longitude=${p.lon}`;
  try {
    const [w, a] = await Promise.all([
      getJSON<Omit<Weather, 'fetchedAt'>>(`https://api.open-meteo.com/v1/forecast?${q}&current=${CURRENT}&hourly=${HOURLY}&daily=${DAILY}&timezone=auto&forecast_days=14`),
      getJSON<{ current?: Air }>(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi,pm10,pm2_5&timezone=auto`).catch(() => null),
    ]);
    const bundle: Bundle = { weather: { ...w, fetchedAt: Date.now() }, air: a?.current ?? null, stale: false };
    try { localStorage.setItem(cacheKey(p), JSON.stringify(bundle)); } catch { /* storage full */ }
    return bundle;
  } catch (e) {
    try {
      const raw = localStorage.getItem(cacheKey(p));
      if (raw) return { ...(JSON.parse(raw) as Bundle), stale: true };
    } catch { /* ignore corrupt cache */ }
    throw new Error(navigator.onLine ? (e instanceof Error ? e.message : 'Could not load weather.') : 'You are offline and there is no saved data for this place yet.');
  }
}

/** Removes filler such as "weather in" so "weather in lahan" searches for "lahan". */
export const cleanQuery = (raw: string) =>
  raw.trim()
    .replace(/^(what('?s| is) )?(the )?(current )?(weather|forecast|temperature)( (in|at|for|of|near))?\s+/i, '')
    .replace(/\s+(weather|forecast|temperature)$/i, '')
    .trim();

export async function searchPlaces(raw: string): Promise<Place[]> {
  const cleaned = cleanQuery(raw);
  // Coordinates such as "26.7, 86.5" work as a fallback when a place name is not found.
  const m = cleaned.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (m) {
    const lat = Number(m[1]), lon = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return [{ id: `${lat},${lon}`, name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon }];
  }
  const [name, ...rest] = cleaned.split(',').map((x) => x.trim()).filter(Boolean);
  if (!name) return [];
  const j = await getJSON<{ results?: { id: number; name: string; latitude: number; longitude: number; country?: string; admin1?: string }[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en`,
  );
  const all = (j.results ?? []).map((r) => ({ id: String(r.id), name: r.name, country: r.country, admin1: r.admin1, lat: r.latitude, lon: r.longitude }));
  const hint = rest.join(' ').toLowerCase(); // e.g. "Lahan, Nepal"
  const filtered = hint ? all.filter((p) => `${p.admin1 ?? ''} ${p.country ?? ''}`.toLowerCase().includes(hint)) : all;
  return (filtered.length ? filtered : all).slice(0, 6);
}

/** Reverse geocoding via BigDataCloud (free, no key). Returns null on any failure. */
export async function reverseName(lat: number, lon: number): Promise<Pick<Place, 'name' | 'admin1' | 'country'> | null> {
  try {
    const ctl = new AbortController();
    const id = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`, { signal: ctl.signal });
    clearTimeout(id);
    if (!r.ok) return null;
    const j = (await r.json()) as { city?: string; locality?: string; principalSubdivision?: string; countryName?: string };
    const name = j.city || j.locality;
    return name ? { name, admin1: j.principalSubdivision || undefined, country: j.countryName || undefined } : null;
  } catch { return null; }
}
