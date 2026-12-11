import { useEffect, useRef, useState, type ReactNode } from 'react';
import { loadWeather } from '../lib/api';
import { nn, nowIndex, spd, tmp } from '../lib/format';
import { wmo } from '../lib/wmo';
import type { Bundle, Place, Unit } from '../types';

export function Compare({ favs, unit }: { favs: Place[]; unit: Unit }) {
  const [sel, setSel] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, Bundle | 'err'>>({});
  const pending = useRef(new Set<string>());

  useEffect(() => {
    favs.filter((f) => sel.includes(f.id) && !rows[f.id] && !pending.current.has(f.id)).forEach((p) => {
      pending.current.add(p.id);
      loadWeather(p)
        .then((b) => setRows((r) => ({ ...r, [p.id]: b })))
        .catch(() => setRows((r) => ({ ...r, [p.id]: 'err' })))
        .finally(() => pending.current.delete(p.id));
    });
  }, [sel, favs, rows]);

  if (favs.length < 2) {
    return <section className="card muted text-sm">Save at least two cities with the ☆ button to compare them side by side.</section>;
  }
  const chosen = favs.filter((f) => sel.includes(f.id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 4 ? [...s, id] : s));

  const line = (label: string, f: (b: Bundle) => ReactNode) => (
    <tr key={label} className="border-t border-black/5 dark:border-white/10">
      <th scope="row" className="muted py-2 pr-3 text-left font-medium">{label}</th>
      {chosen.map((p) => {
        const b = rows[p.id];
        return <td key={p.id} className="px-2 py-2 text-center">{b === undefined ? '…' : b === 'err' ? 'n/a' : f(b)}</td>;
      })}
    </tr>
  );

  return (
    <section className="card">
      <p className="muted mb-2 text-sm">Pick up to 4 saved cities.</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {favs.map((f) => (
          <button key={f.id} className={`btn ${sel.includes(f.id) ? 'on' : ''}`} aria-pressed={sel.includes(f.id)} onClick={() => toggle(f.id)}>{f.name}</button>
        ))}
      </div>
      {chosen.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr><th className="sr-only">Metric</th>{chosen.map((p) => <th key={p.id} className="px-2 py-2 text-center">{p.name}</th>)}</tr>
            </thead>
            <tbody>
              {line('Now', (b) => <span>{wmo(b.weather.current.weather_code, !b.weather.current.is_day).icon} {tmp(b.weather.current.temperature_2m, unit)}{unit}</span>)}
              {line('Condition', (b) => wmo(b.weather.current.weather_code, !b.weather.current.is_day).label)}
              {line('Feels like', (b) => `${tmp(b.weather.current.apparent_temperature, unit)}${unit}`)}
              {line('High / Low', (b) => `${tmp(b.weather.daily.temperature_2m_max[0], unit)} / ${tmp(b.weather.daily.temperature_2m_min[0], unit)}`)}
              {line('Humidity', (b) => (b.weather.current.relative_humidity_2m == null ? '–' : `${b.weather.current.relative_humidity_2m}%`))}
              {line('Wind', (b) => spd(b.weather.current.wind_speed_10m, unit))}
              {line('Max rain chance (24h)', (b) => {
                const i = nowIndex(b.weather);
                const v = b.weather.hourly.precipitation_probability.slice(i, i + 24).filter(nn);
                return v.length ? `${Math.max(...v)}%` : '–';
              })}
              {line('Air quality (US AQI)', (b) => (b.air?.us_aqi == null ? '–' : Math.round(b.air.us_aqi)))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
