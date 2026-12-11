import { Charts } from './Charts';
import { Stat } from './ui';
import { dayName, hhmm, isDayAt, nn, spd, tmp, uvInfo } from '../lib/format';
import { wmo } from '../lib/wmo';
import type { N, Unit, Weather } from '../types';

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const avg = (a: (N | undefined)[]) => {
  const v = a.filter(nn);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
};

export function DayView({ w, unit, sel, onSelect }: { w: Weather; unit: Unit; sel: number; onSelect: (k: number) => void }) {
  const d = w.daily, date = d.time[sel], last = d.time.length - 1;
  const lead = new Date(`${d.time[0]}T12:00`).getDay();
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...d.time.map((_, k) => k)];
  const cond = wmo(d.weather_code[sel]);
  const start = w.hourly.time.findIndex((t) => t.startsWith(date));
  const idxs = start < 0 ? [] : Array.from({ length: 24 }, (_, k) => start + k).filter((j) => j < w.hourly.time.length && w.hourly.time[j].startsWith(date));
  const hum = avg(idxs.map((j) => w.hourly.relative_humidity_2m[j]));
  const pres = avg(idxs.map((j) => w.hourly.pressure_msl?.[j]));
  const rainP = d.precipitation_probability_max[sel], rainMm = d.precipitation_sum[sel];
  const mins = Math.round((new Date(d.sunset[sel]).getTime() - new Date(d.sunrise[sel]).getTime()) / 60000);
  const hi = d.temperature_2m_max[sel], lo = d.temperature_2m_min[sel], uv = d.uv_index_max[sel], wind = d.wind_speed_10m_max[sel];
  const storm = idxs.some((j) => (w.hourly.weather_code[j] ?? 0) >= 95);

  const tips: string[] = [];
  if (rainP != null && rainP >= 40) tips.push('☂️ Take an umbrella; rain is likely this day.');
  if (storm) tips.push('⛈️ Thunderstorms appear in the forecast. Avoid open areas and tall trees when they pass.');
  if (uv != null && uv >= 6) tips.push('🧴 High UV. Use sunscreen and avoid midday sun.');
  if (hi != null && hi >= 32) tips.push('💧 Hot day. Drink plenty of water.');
  if (lo != null && lo <= 8) tips.push('🧥 Cold morning and night. Dress in layers.');
  if (wind != null && wind >= 40) tips.push('💨 Strong winds expected.');
  if (!tips.length) tips.push('✅ No special precautions. A comfortable day.');

  return (
    <div className="space-y-4">
      <section className="card" aria-label="Calendar">
        <h3 className="mb-2 font-semibold">Pick a day</h3>
        <div className="grid grid-cols-7 gap-1 text-center">
          {WD.map((n) => <div key={n} className="muted text-xs font-medium">{n}</div>)}
          {cells.map((k, n) =>
            k === null ? <div key={`b${n}`} /> : (
              <button
                key={d.time[k]}
                onClick={() => onSelect(k)}
                aria-pressed={k === sel}
                aria-label={`${new Date(`${d.time[k]}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, high ${tmp(d.temperature_2m_max[k], unit)}, low ${tmp(d.temperature_2m_min[k], unit)}`}
                className={`rounded-xl px-1 py-2 text-xs ring-1 ring-black/5 dark:ring-white/10 ${k === sel ? 'on' : 'bg-white/60 hover:bg-sky-50 dark:bg-slate-700/40 dark:hover:bg-slate-700'}`}
              >
                <div className="text-sm font-semibold">{Number(d.time[k].slice(8, 10))}</div>
                <div className="text-base" aria-hidden>{wmo(d.weather_code[k]).icon}</div>
                <div>{tmp(d.temperature_2m_max[k], unit)}<span className="opacity-70"> {tmp(d.temperature_2m_min[k], unit)}</span></div>
              </button>
            ),
          )}
        </div>
        <p className="muted mt-2 text-xs">Forecast data is available for the next {d.time.length} days.</p>
      </section>

      <section className="card">
        <div className="flex items-center justify-between gap-2">
          <button className="btn" onClick={() => onSelect(sel - 1)} disabled={sel === 0} aria-label="Previous day">‹</button>
          <div className="text-center">
            <h2 className="text-lg font-semibold">{new Date(`${date}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <p className="muted text-xs">{sel === 0 ? 'Today' : sel === 1 ? 'Tomorrow' : dayName(date, sel)}</p>
          </div>
          <button className="btn" onClick={() => onSelect(sel + 1)} disabled={sel === last} aria-label="Next day">›</button>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <span className="text-6xl" aria-hidden>{cond.icon}</span>
          <div>
            <div className="text-3xl font-bold">{tmp(hi, unit)} <span className="muted text-xl font-medium">/ {tmp(lo, unit)}{unit}</span></div>
            <div className="muted text-sm">{cond.label}</div>
          </div>
        </div>
      </section>

      <section aria-label="Day details" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon="☔" label="Rain chance" value={rainP == null ? '–' : `${rainP}%`} sub={rainMm == null ? undefined : `${rainMm.toFixed(1)} mm expected`} />
        <Stat icon="💨" label="Max wind" value={spd(wind, unit)} />
        <Stat icon="💧" label="Humidity (avg)" value={hum == null ? '–' : `${Math.round(hum)}%`} />
        <Stat icon="🧭" label="Pressure (avg)" value={pres == null ? '–' : `${Math.round(pres)} hPa`} />
        <Stat icon="🕶️" label="UV max" value={uv == null ? '–' : uv.toFixed(1)} sub={uvInfo(uv)} />
        <Stat icon="🌅" label="Sunrise" value={hhmm(d.sunrise[sel])} />
        <Stat icon="🌇" label="Sunset" value={hhmm(d.sunset[sel])} />
        <Stat icon="☀️" label="Daylight" value={Number.isFinite(mins) ? `${Math.floor(mins / 60)}h ${mins % 60}m` : '–'} />
      </section>

      <section className="card" aria-label="Tips for the day">
        <h3 className="font-semibold">Tips for this day</h3>
        <ul className="mt-2 space-y-1 text-sm">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="card" aria-label="Hourly breakdown">
        <h3 className="mb-2 font-semibold">Hour by hour</h3>
        <ul className="flex gap-2 overflow-x-auto pb-2">
          {idxs.map((j) => {
            const t = w.hourly.time[j];
            return (
              <li key={t} className="flex min-w-[64px] flex-col items-center rounded-xl bg-sky-50 px-2 py-2 text-sm dark:bg-slate-700/50">
                <span className="muted text-xs">{hhmm(t)}</span>
                <span className="my-1 text-xl" aria-hidden>{wmo(w.hourly.weather_code[j], !isDayAt(w, t)).icon}</span>
                <span className="font-semibold">{tmp(w.hourly.temperature_2m[j], unit)}</span>
                <span className="text-xs text-sky-600 dark:text-sky-300">{w.hourly.precipitation_probability[j] ?? '–'}%</span>
                <span className="muted text-xs">{spd(w.hourly.wind_speed_10m[j], unit).replace(' km/h', '').replace(' mph', '')}</span>
              </li>
            );
          })}
        </ul>
        <p className="muted text-xs">Each hour shows temperature, rain chance and wind speed ({unit === 'F' ? 'mph' : 'km/h'}).</p>
      </section>

      <Charts w={w} unit={unit} date={date} />
    </div>
  );
}
