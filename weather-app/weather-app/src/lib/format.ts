import type { N, Unit, Weather } from '../types';

export const nn = (v: N | undefined): v is number => v != null;
export const cT = (v: N, u: Unit): N => (v == null ? null : Math.round((u === 'F' ? v * 1.8 + 32 : v) * 10) / 10);
export const cW = (v: N, u: Unit): N => (v == null ? null : Math.round((u === 'F' ? v * 0.621371 : v) * 10) / 10);
export const tmp = (v: N, u: Unit) => (v == null ? '–' : `${Math.round(u === 'F' ? v * 1.8 + 32 : v)}°`);
export const spd = (v: N, u: Unit) => (v == null ? '–' : `${Math.round(u === 'F' ? v * 0.621371 : v)} ${u === 'F' ? 'mph' : 'km/h'}`);
export const hhmm = (iso: string) => iso.slice(11, 16);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const compass = (d: N) => (d == null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8]);
export const dayName = (iso: string, i: number) => (i === 0 ? 'Today' : new Date(`${iso}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }));

/** Index of the current hour in the hourly arrays. */
export const nowIndex = (w: Weather) => Math.max(0, w.hourly.time.findIndex((t) => t >= w.current.time.slice(0, 13)));

export const isDayAt = (w: Weather, t: string) => {
  const d = w.daily.time.indexOf(t.slice(0, 10));
  return d < 0 ? true : t >= w.daily.sunrise[d] && t < w.daily.sunset[d];
};

export function aqiInfo(v: N): { label: string; bar: string } {
  if (v == null) return { label: 'Unavailable', bar: 'bg-slate-400' };
  if (v <= 50) return { label: 'Good', bar: 'bg-green-500' };
  if (v <= 100) return { label: 'Moderate', bar: 'bg-yellow-400' };
  if (v <= 150) return { label: 'Unhealthy for sensitive groups', bar: 'bg-orange-500' };
  if (v <= 200) return { label: 'Unhealthy', bar: 'bg-red-500' };
  if (v <= 300) return { label: 'Very unhealthy', bar: 'bg-purple-600' };
  return { label: 'Hazardous', bar: 'bg-rose-900' };
}

export const uvInfo = (v: N) => (v == null ? '' : v < 3 ? 'Low' : v < 6 ? 'Moderate' : v < 8 ? 'High' : v < 11 ? 'Very high' : 'Extreme');
