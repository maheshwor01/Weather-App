import { aqiInfo, compass, dayName, hhmm, isDayAt, nn, nowIndex, spd, tmp, uvInfo } from '../lib/format';
import { summary, type Alert } from '../lib/insights';
import { wmo } from '../lib/wmo';
import { Stat } from './ui';
import type { Air, Place, Unit, Weather } from '../types';

const where = (p: Place) => [p.admin1, p.country].filter(Boolean).join(', ');

interface Props {
  w: Weather; air: Air | null; place: Place; unit: Unit; alerts: Alert[]; recs: string[];
  isFav: boolean; loading: boolean; days: 7 | 14;
  onToggleFav: () => void; onRefresh: () => void; onDays: (d: 7 | 14) => void; onPickDay: (k: number) => void;
}

export function Overview({ w, air, place, unit, alerts, recs, isFav, loading, days, onToggleFav: toggleFav, onRefresh, onDays: setDays, onPickDay }: Props) {
  const idx = nowIndex(w);
  const lo = Math.min(...w.daily.temperature_2m_min.filter(nn));
  const hi = Math.max(...w.daily.temperature_2m_max.filter(nn));
  const c = w.current, cond = wmo(c.weather_code, !c.is_day);
  const aq = aqiInfo(air?.us_aqi ?? null);
  const vis = w.hourly.visibility[idx];
  const uv = w.hourly.uv_index[idx];
  return (
    <div className="space-y-4">
      {alerts.length > 0 && (
        <section aria-label="Forecast alerts" className="space-y-2">
          {alerts.map((a) => (
            <div key={a.title} role="alert" className={`rounded-xl px-4 py-3 text-sm ${a.level === 'warning' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'}`}>
              <strong>{a.level === 'warning' ? '⚠️' : 'ℹ️'} {a.title}.</strong> {a.detail}
            </div>
          ))}
          <p className="muted text-xs">Heads-ups are derived from forecast values. They are not official warnings; check your national weather service for those.</p>
        </section>
      )}

      <section className="card">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">{place.name}</h2>
            <p className="muted text-sm">{where(place) || w.timezone}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn" aria-pressed={isFav} aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'} onClick={toggleFav}>{isFav ? '★' : '☆'}</button>
            <button className="btn" onClick={() => onRefresh()} aria-label="Refresh weather" disabled={loading}>{loading ? '…' : '⟳'}</button>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <span className="text-6xl" aria-hidden>{cond.icon}</span>
          <div>
            <div className="text-5xl font-bold">{tmp(c.temperature_2m, unit)}{c.temperature_2m != null && unit}</div>
            <div className="muted text-sm">{cond.label} · Feels like {tmp(c.apparent_temperature, unit)}</div>
            <div className="muted text-sm">H {tmp(w.daily.temperature_2m_max[0], unit)} · L {tmp(w.daily.temperature_2m_min[0], unit)}</div>
          </div>
        </div>
        <p className="mt-3 text-sm">{summary(w, unit)}</p>
      </section>

      <section aria-label="Details" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon="💧" label="Humidity" value={c.relative_humidity_2m == null ? '–' : `${c.relative_humidity_2m}%`} />
        <Stat icon="💨" label="Wind" value={spd(c.wind_speed_10m, unit)} sub={`${compass(c.wind_direction_10m)} · gusts ${spd(c.wind_gusts_10m, unit)}`} />
        <Stat icon="🧭" label="Pressure" value={c.pressure_msl == null ? '–' : `${Math.round(c.pressure_msl)} hPa`} />
        <Stat icon="👁️" label="Visibility" value={vis == null ? '–' : unit === 'F' ? `${(vis / 1609.34).toFixed(1)} mi` : `${(vis / 1000).toFixed(1)} km`} />
        <Stat icon="🕶️" label="UV index" value={uv == null ? '–' : uv.toFixed(1)} sub={`${uvInfo(uv)} · max today ${w.daily.uv_index_max[0] ?? '–'}`} />
        <Stat icon="🌅" label="Sunrise" value={hhmm(w.daily.sunrise[0])} />
        <Stat icon="🌇" label="Sunset" value={hhmm(w.daily.sunset[0])} />
        <Stat icon="☔" label="Rain chance" value={w.hourly.precipitation_probability[idx] == null ? '–' : `${w.hourly.precipitation_probability[idx]}%`} sub={`Today max ${w.daily.precipitation_probability_max[0] ?? '–'}%`} />
      </section>

      <section className="card" aria-label="Air quality">
        <h3 className="font-semibold">Air quality</h3>
        {air?.us_aqi == null ? (
          <p className="muted mt-1 text-sm">Air-quality data is not available for this location.</p>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${aq.bar}`} aria-hidden />
              <span className="text-2xl font-bold">{Math.round(air.us_aqi)}</span>
              <span className="text-sm">US AQI · {aq.label}</span>
            </div>
            <span className="muted text-sm">PM2.5 {air.pm2_5 == null ? '–' : `${air.pm2_5.toFixed(1)} µg/m³`}</span>
            <span className="muted text-sm">PM10 {air.pm10 == null ? '–' : `${air.pm10.toFixed(1)} µg/m³`}</span>
          </div>
        )}
      </section>

      <section className="card" aria-label="Recommendations">
        <h3 className="font-semibold">Recommendations</h3>
        <ul className="mt-2 space-y-1 text-sm">{recs.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <section className="card" aria-label="Hourly forecast">
        <h3 className="mb-2 font-semibold">Next 24 hours</h3>
        <ul className="flex gap-2 overflow-x-auto pb-2">
          {w.hourly.time.slice(idx, idx + 24).map((t, k) => (
            <li key={t} className="flex min-w-[64px] flex-col items-center rounded-xl bg-sky-50 px-2 py-2 text-sm dark:bg-slate-700/50">
              <span className="muted text-xs">{k === 0 ? 'Now' : hhmm(t)}</span>
              <span className="my-1 text-xl" aria-hidden>{wmo(w.hourly.weather_code[idx + k], !isDayAt(w, t)).icon}</span>
              <span className="font-semibold">{tmp(w.hourly.temperature_2m[idx + k], unit)}</span>
              <span className="text-xs text-sky-600 dark:text-sky-300">{w.hourly.precipitation_probability[idx + k] ?? '–'}%</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-label="Daily forecast">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">{days}-day forecast <span className="muted text-xs font-normal">(tap a day for details)</span></h3>
          <button className="btn !py-1" onClick={() => setDays(days === 7 ? 14 : 7)}>Show {days === 7 ? 14 : 7} days</button>
        </div>
        <ul className="divide-y divide-black/5 dark:divide-white/10">
          {w.daily.time.slice(0, days).map((t, k) => {
            const mn = w.daily.temperature_2m_min[k], mx = w.daily.temperature_2m_max[k];
            const ok = mn != null && mx != null && hi > lo;
            const left = ok ? ((mn - lo) / (hi - lo)) * 100 : 0;
            const width = ok ? Math.max(4, ((mx - mn) / (hi - lo)) * 100) : 0;
            return (
              <li key={t}><button className="flex w-full items-center gap-2 rounded-lg py-2 text-left text-sm hover:bg-sky-50 dark:hover:bg-slate-700/40" onClick={() => onPickDay(k)}>
                <span className="w-16 shrink-0">{dayName(t, k)}</span>
                <span className="w-7 text-lg" aria-hidden>{wmo(w.daily.weather_code[k]).icon}</span>
                <span className="w-10 text-xs text-sky-600 dark:text-sky-300">{w.daily.precipitation_probability_max[k] ?? '–'}%</span>
                <span className="w-9 text-right">{tmp(mn, unit)}</span>
                <span className="relative h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700"><span className="absolute h-full rounded-full bg-gradient-to-r from-sky-400 to-orange-400" style={{ left: `${left}%`, width: `${width}%` }} /></span>
                <span className="w-9 font-semibold">{tmp(mx, unit)}</span>
              </button></li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
