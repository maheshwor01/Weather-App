import type { Air, N, Unit, Weather } from '../types';
import { cap, nn, nowIndex, spd, tmp } from './format';
import { wmo } from './wmo';

export interface Alert { level: 'warning' | 'watch'; title: string; detail: string }

/** Heads-ups derived from the next 48h of forecast values. These are NOT official government warnings. */
export function derivedAlerts(w: Weather, u: Unit): Alert[] {
  const i = nowIndex(w), h = w.hourly, out: Alert[] = [];
  const win = (a: N[]) => a.slice(i, i + 48).filter(nn);
  const hi = Math.max(...win(h.temperature_2m)), lo = Math.min(...win(h.temperature_2m));
  const rain = Math.max(...win(h.precipitation)), wind = Math.max(...win(h.wind_speed_10m)), uv = Math.max(...win(h.uv_index));
  const storm = h.weather_code.slice(i, i + 48).some((c) => c != null && c >= 95);
  if (hi >= 38) out.push({ level: 'warning', title: 'Extreme heat', detail: `Temperatures may reach ${tmp(hi, u)} in the next 48 hours.` });
  else if (hi >= 35) out.push({ level: 'watch', title: 'Hot weather', detail: `Highs near ${tmp(hi, u)} expected. Stay hydrated.` });
  if (lo <= -10) out.push({ level: 'warning', title: 'Severe cold', detail: `Temperatures may drop to ${tmp(lo, u)}.` });
  else if (lo <= 0) out.push({ level: 'watch', title: 'Freezing temperatures', detail: `Lows near ${tmp(lo, u)} expected.` });
  if (rain >= 10) out.push({ level: 'warning', title: 'Intense rainfall', detail: `Rain rates up to ${rain.toFixed(1)} mm/h forecast.` });
  else if (rain >= 4) out.push({ level: 'watch', title: 'Heavy rain', detail: `Rain rates up to ${rain.toFixed(1)} mm/h forecast.` });
  if (wind >= 60) out.push({ level: 'warning', title: 'Damaging winds', detail: `Winds up to ${spd(wind, u)} forecast.` });
  else if (wind >= 40) out.push({ level: 'watch', title: 'Strong winds', detail: `Winds up to ${spd(wind, u)} forecast.` });
  if (storm) out.push({ level: 'warning', title: 'Thunderstorms possible', detail: 'Thunderstorm conditions appear in the forecast.' });
  if (uv >= 8) out.push({ level: 'watch', title: 'Very high UV', detail: `UV index up to ${Math.round(uv)} forecast.` });
  return out;
}

export function summary(w: Weather, u: Unit): string {
  const c = w.current, d = w.daily, i = nowIndex(w);
  const cond = wmo(c.weather_code, !c.is_day).label.toLowerCase();
  const p = d.precipitation_probability_max[0];
  const rain = p == null ? '' : p >= 60 ? ` Rain is likely today (${p}% chance).` : p >= 25 ? ` There is a ${p}% chance of rain today.` : ' Rain is unlikely today.';
  const later = w.hourly.temperature_2m[i + 6];
  const now = c.temperature_2m;
  const trend = now != null && later != null ? (later - now >= 3 ? ' It will warm up over the next 6 hours.' : now - later >= 3 ? ' It will cool down over the next 6 hours.' : '') : '';
  return `${cap(cond)}, ${tmp(now, u)} and feeling like ${tmp(c.apparent_temperature, u)}. Today's high is ${tmp(d.temperature_2m_max[0], u)}, low ${tmp(d.temperature_2m_min[0], u)}.${rain}${trend}`;
}

export function recommendations(w: Weather, air: Air | null): string[] {
  const i = nowIndex(w), c = w.current, out: string[] = [];
  const rain = Math.max(0, ...w.hourly.precipitation_probability.slice(i, i + 12).filter(nn));
  const uv = w.daily.uv_index_max[0] ?? 0, feels = c.apparent_temperature, gust = c.wind_gusts_10m ?? 0;
  if (rain >= 40) out.push('☂️ Take an umbrella: rain is likely in the next 12 hours.');
  if (uv >= 6) out.push('🧴 UV is high today. Use sunscreen and sunglasses, and seek shade around midday.');
  else if (uv >= 3) out.push('🧴 Moderate UV today. Sunscreen is a good idea for long spells outside.');
  if (feels != null && feels <= 5) out.push('🧥 It feels cold. Wear a warm jacket and layers.');
  else if (feels != null && feels <= 14) out.push('🧥 A light jacket is a good idea.');
  if (feels != null && feels >= 32) out.push('💧 It feels hot. Drink water and avoid strenuous activity in the afternoon.');
  if (gust >= 40) out.push('💨 Gusty winds. Secure loose items and take care when cycling or driving.');
  if (air?.us_aqi != null && air.us_aqi >= 101) out.push('😷 Air quality is poor. Sensitive groups should limit outdoor exertion; consider a mask.');
  if (!out.length) out.push('✅ Conditions look comfortable. A good time to be outside.');
  return out;
}

export interface Prediction {
  slope: number; sigma: number;
  points: { date: string; temp: number; band: number }[];
  wetDays: number; rainTotal: number;
  hot: { date: string; v: number } | null; cold: { date: string; v: number } | null;
}

/** Real-forecast stats plus a least-squares trend extrapolated 3 days past the forecast window. */
export function predict(w: Weather): Prediction | null {
  const d = w.daily, pts: { k: number; v: number }[] = [];
  d.time.forEach((_, k) => {
    const a = d.temperature_2m_max[k], b = d.temperature_2m_min[k];
    if (a != null && b != null) pts.push({ k, v: (a + b) / 2 });
  });
  if (pts.length < 7) return null;
  const n = pts.length, mx = pts.reduce((s, p) => s + p.k, 0) / n, my = pts.reduce((s, p) => s + p.v, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.k - mx) ** 2, 0), sxy = pts.reduce((s, p) => s + (p.k - mx) * (p.v - my), 0);
  const slope = sxx ? sxy / sxx : 0, ic = my - slope * mx;
  const sigma = Math.sqrt(pts.reduce((s, p) => s + (p.v - (ic + slope * p.k)) ** 2, 0) / Math.max(1, n - 2));
  const last = d.time[d.time.length - 1];
  const points = [1, 2, 3].map((j) => {
    const dt = new Date(`${last}T00:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + j);
    return { date: dt.toISOString().slice(0, 10), temp: ic + slope * (d.time.length - 1 + j), band: 1.5 * sigma * (1 + 0.25 * j) };
  });
  const ext = (arr: N[], pick: 'max' | 'min') => {
    let best: { date: string; v: number } | null = null;
    for (let k = 0; k < arr.length; k++) {
      const v = arr[k];
      if (v == null) continue;
      if (best === null || (pick === 'max' ? v > best.v : v < best.v)) best = { date: d.time[k], v };
    }
    return best as { date: string; v: number } | null;
  };
  return {
    slope, sigma, points,
    wetDays: d.precipitation_probability_max.filter((p) => p != null && p >= 50).length,
    rainTotal: d.precipitation_sum.filter(nn).reduce((s, v) => s + v, 0),
    hot: ext(d.temperature_2m_max, 'max'), cold: ext(d.temperature_2m_min, 'min'),
  };
}
