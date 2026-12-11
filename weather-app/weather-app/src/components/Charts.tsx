import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cT, cW, hhmm, nowIndex } from '../lib/format';
import type { Unit, Weather } from '../types';

type M = 'temp' | 'rain' | 'wind' | 'humidity';

export function Charts({ w, unit, date }: { w: Weather; unit: Unit; date?: string }) {
  const [m, setM] = useState<M>('temp');
  const [hrs, setHrs] = useState(24);
  const h = w.hourly;
  const i = date ? Math.max(0, h.time.findIndex((t) => t.startsWith(date))) : nowIndex(w);
  const span = date ? 24 : hrs;
  const cfg: Record<M, { label: string; color: string; suffix: string; max?: number }> = {
    temp: { label: 'Temperature', color: '#f97316', suffix: `°${unit}` },
    rain: { label: 'Rain probability', color: '#3b82f6', suffix: '%', max: 100 },
    wind: { label: 'Wind speed', color: '#14b8a6', suffix: unit === 'F' ? ' mph' : ' km/h' },
    humidity: { label: 'Humidity', color: '#8b5cf6', suffix: '%', max: 100 },
  };
  const data = h.time.slice(i, i + span).map((t, k) => ({
    t: span > 24 ? `${t.slice(8, 10)}/${t.slice(5, 7)} ${hhmm(t)}` : hhmm(t),
    temp: cT(h.temperature_2m[i + k], unit),
    rain: h.precipitation_probability[i + k],
    wind: cW(h.wind_speed_10m[i + k], unit),
    humidity: h.relative_humidity_2m[i + k],
  }));
  const c = cfg[m];

  return (
    <section className="card" aria-label="Hourly charts">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {(Object.keys(cfg) as M[]).map((k) => (
          <button key={k} className={`btn ${m === k ? 'on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{cfg[k].label}</button>
        ))}
        {!date && (
          <div className="ml-auto flex gap-2">
            {[24, 72].map((n) => (
              <button key={n} className={`btn ${hrs === n ? 'on' : ''}`} aria-pressed={hrs === n} onClick={() => setHrs(n)}>{n}h</button>
            ))}
          </div>
        )}
      </div>
      <div className="h-72" role="img" aria-label={`${c.label} ${date ? 'for this day' : `for the next ${span} hours`}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={c.color} stopOpacity={0.4} />
                <stop offset="95%" stopColor={c.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis dataKey="t" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={28} />
            <YAxis tick={{ fontSize: 11 }} domain={c.max ? [0, c.max] : ['auto', 'auto']} />
            <Tooltip contentStyle={{ background: 'var(--tip)', color: 'var(--tipText)', border: 'none', borderRadius: 12 }} formatter={(v: unknown) => `${String(v)}${c.suffix}`} />
            <Area type="monotone" name={c.label} dataKey={m} stroke={c.color} strokeWidth={2} fill="url(#fill)" connectNulls />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
