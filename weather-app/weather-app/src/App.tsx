import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadWeather, reverseName } from './lib/api';
import { derivedAlerts, predict, recommendations } from './lib/insights';
import { useInstall, useLocal, useOnline } from './hooks';
import { Charts } from './components/Charts';
import { Compare } from './components/Compare';
import { Overview } from './components/Overview';
import { PredictionTab } from './components/PredictionTab';
import { DayView } from './components/DayView';
import { SearchBox } from './components/ui';
import type { Bundle, Place, Unit } from './types';

const TABS = [['overview', 'Overview'], ['day', 'Calendar'], ['charts', 'Charts'], ['radar', 'Radar'], ['compare', 'Compare'], ['predict', 'Prediction']] as const;
type Tab = (typeof TABS)[number][0];
type Theme = 'system' | 'light' | 'dark';
const THEME_ICON: Record<Theme, string> = { system: '🖥️', light: '☀️', dark: '🌙' };
const fid = (p: Place) => (p.id === 'here' ? `${p.lat.toFixed(2)},${p.lon.toFixed(2)}` : p.id);

export default function App() {
  const [unit, setUnit] = useLocal<Unit>('wx:unit', 'C');
  const [theme, setTheme] = useLocal<Theme>('wx:theme', 'system');
  const [favs, setFavs] = useLocal<Place[]>('wx:favs', []);
  const [place, setPlace] = useLocal<Place | null>('wx:place', null);
  const [data, setData] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [days, setDays] = useState<7 | 14>(7);
  const [sel, setSel] = useState(0);
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('Notification' in window ? Notification.permission : 'unsupported');
  const online = useOnline();
  const install = useInstall();

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches));
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const load = useCallback(async (p: Place) => {
    setLoading(true); setError(null);
    try { setData(await loadWeather(p)); }
    catch (e) { setData(null); setError(e instanceof Error ? e.message : 'Could not load weather.'); }
    finally { setLoading(false); }
  }, []);

  const pkey = place ? `${place.lat},${place.lon}` : '';
  useEffect(() => { if (place) void load(place); }, [pkey, load]); // name updates must not refetch
  useEffect(() => { if (online && place) void load(place); }, [online]); // refresh when connection returns
  useEffect(() => {
    if (!place) return;
    const id = setInterval(() => { if (navigator.onLine) void load(place); }, 15 * 60 * 1000);
    return () => clearInterval(id);
  }, [place, load]);

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) { setError('Geolocation is not supported on this device. Search for a city instead.'); return; }
    setLoading(true); setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setPlace({ id: 'here', name: 'My location', lat, lon });
        void reverseName(lat, lon).then((n) => {
          if (n) setPlace((p) => (p && p.id === 'here' && p.lat === lat && p.lon === lon ? { ...p, ...n } : p));
        });
      },
      (err) => {
        setLoading(false);
        setError(err.code === 1 ? 'Location permission was denied. Allow it in your browser settings, or search for a city.' : 'Could not determine your location. Search for a city instead.');
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  }, [setPlace]);

  useEffect(() => { if (!place) locate(); }, []); // detect location on first launch

  const w = data?.weather;
  const air = data?.air ?? null;
  const alerts = useMemo(() => (w ? derivedAlerts(w, unit) : []), [w, unit]);
  const recs = useMemo(() => (w ? recommendations(w, air) : []), [w, air]);
  const pred = useMemo(() => (w ? predict(w) : null), [w]);
  const isFav = !!place && favs.some((f) => f.id === fid(place));

  useEffect(() => {
    if (!w || !place || perm !== 'granted') return;
    alerts.filter((a) => a.level === 'warning').forEach((a) => {
      const k = `wx:notified:${fid(place)}:${a.title}:${new Date().toDateString()}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, '1');
      const body = `${place.name}: ${a.detail}`;
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then((r) => r.showNotification(a.title, { body, icon: '/icon-192.png' })).catch(() => new Notification(a.title, { body }));
      } else new Notification(a.title, { body });
    });
  }, [alerts, w, place, perm]);

  const toggleFav = () => {
    if (!place) return;
    const id = fid(place);
    setFavs((f) => (f.some((x) => x.id === id) ? f.filter((x) => x.id !== id) : [...f, { ...place, id }]));
  };
  const askNotif = () => { void Notification.requestPermission().then(setPerm); };
  const cycleTheme = () => setTheme((t) => (t === 'system' ? 'light' : t === 'light' ? 'dark' : 'system'));


  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 sm:px-6">
      <header className="sticky top-0 z-20 -mx-3 mb-3 flex flex-wrap items-center gap-2 bg-sky-100/80 px-3 py-3 backdrop-blur dark:bg-slate-900/80 sm:-mx-6 sm:px-6">
        <h1 className="text-lg font-bold">🌤️ Skycast</h1>
        <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1"><SearchBox onPick={setPlace} /></div>
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={locate} aria-label="Use my location" title="Use my location">📍</button>
          <button className="btn" onClick={() => setUnit(unit === 'C' ? 'F' : 'C')} aria-label={`Switch to °${unit === 'C' ? 'F' : 'C'}`}>°{unit}</button>
          <button className="btn" onClick={cycleTheme} aria-label={`Theme: ${theme}. Click to change`} title={`Theme: ${theme}`}>{THEME_ICON[theme]}</button>
          {perm === 'default' && <button className="btn" onClick={askNotif} aria-label="Enable severe weather notifications" title="Enable notifications">🔔</button>}
          {install && <button className="btn" onClick={install}>Install</button>}
        </div>
      </header>

      {favs.length > 0 && (
        <nav aria-label="Saved locations" className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {favs.map((f) => (
            <span key={f.id} className="btn !py-1 whitespace-nowrap">
              <button onClick={() => setPlace(f)} className="rounded">{f.name}</button>
              <button onClick={() => setFavs((x) => x.filter((y) => y.id !== f.id))} aria-label={`Remove ${f.name}`} className="muted ml-1 rounded">×</button>
            </span>
          ))}
        </nav>
      )}

      {!online && <p role="status" className="mb-3 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">You are offline. Showing the last saved data where available.</p>}
      {data?.stale && w && <p role="status" className="mb-3 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">Showing saved data from {new Date(w.fetchedAt).toLocaleString()}. It may be out of date.</p>}

      {loading && !w && <div className="space-y-3" aria-busy="true" aria-label="Loading weather">{[40, 24, 32].map((h, k) => <div key={k} className="card animate-pulse" style={{ height: h * 4 }} />)}</div>}

      {error && !w && (
        <div role="alert" className="card">
          <p className="font-semibold">Something went wrong</p>
          <p className="muted mt-1 text-sm">{error}</p>
          <div className="mt-3 flex gap-2">
            {place && <button className="btn" onClick={() => void load(place)}>Try again</button>}
            <button className="btn" onClick={locate}>📍 Use my location</button>
          </div>
        </div>
      )}

      {!place && !loading && !error && (
        <div className="card text-center">
          <p className="text-lg font-semibold">Welcome to Skycast</p>
          <p className="muted mt-1 text-sm">Search for a city above or allow location access.</p>
          <button className="btn mt-3" onClick={locate}>📍 Use my location</button>
        </div>
      )}

      {w && place && (
        <>
          <nav aria-label="Sections" className="mb-4 flex gap-2 overflow-x-auto">
            {TABS.map(([k, label]) => (
              <button key={k} className={`btn whitespace-nowrap ${tab === k ? 'on' : ''}`} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{label}</button>
            ))}
          </nav>

          {tab === 'overview' && (
            <Overview w={w} air={air} place={place} unit={unit} alerts={alerts} recs={recs} isFav={isFav} loading={loading} days={days}
              onToggleFav={toggleFav} onRefresh={() => void load(place)} onDays={setDays} onPickDay={(k) => { setSel(k); setTab('day'); }} />
          )}

          {tab === 'day' && <DayView w={w} unit={unit} sel={Math.min(sel, w.daily.time.length - 1)} onSelect={setSel} />}

          {tab === 'charts' && <Charts w={w} unit={unit} />}

          {tab === 'radar' && (
            <section className="card">
              <h3 className="mb-1 font-semibold">Rain map</h3>
              <p className="muted mb-3 text-sm">Open-Meteo has no radar tiles, so this map is an embedded third-party layer from Windy.com (forecast model, not live radar).</p>
              {online ? (
                <iframe title="Rain map" loading="lazy" className="h-[420px] w-full rounded-xl" src={`https://embed.windy.com/embed2.html?lat=${place.lat}&lon=${place.lon}&zoom=7&level=surface&overlay=rain&product=ecmwf&marker=true&message=true&type=map&location=coordinates`} />
              ) : (
                <p className="muted rounded-xl bg-slate-100 p-6 text-center text-sm dark:bg-slate-700/50">The map needs an internet connection.</p>
              )}
            </section>
          )}

          {tab === 'compare' && <Compare favs={favs} unit={unit} />}

          {tab === 'predict' && <PredictionTab pred={pred} unit={unit} />}
        </>
      )}

      <footer className="muted mt-8 text-center text-xs">
        Weather and air-quality data by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0).
        {w && ` Updated ${new Date(w.fetchedAt).toLocaleTimeString()}.`}
      </footer>
    </div>
  );
}
