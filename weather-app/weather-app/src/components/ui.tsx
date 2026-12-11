import { useEffect, useState } from 'react';
import { searchPlaces } from '../lib/api';
import type { Place } from '../types';

export function Stat({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="card !p-3">
      <div className="muted flex items-center gap-1 text-xs font-medium uppercase tracking-wide">
        <span aria-hidden>{icon}</span>{label}
      </div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
      {sub && <div className="muted text-xs">{sub}</div>}
    </div>
  );
}

export function SearchBox({ onPick }: { onPick: (p: Place) => void }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); setErr(''); return; }
    const id = setTimeout(async () => {
      setBusy(true); setErr('');
      try {
        const r = await searchPlaces(q.trim());
        setRes(r);
        if (!r.length) setErr('No match. Try just the city name, or coordinates like 48.85, 2.35.');
      } catch {
        setRes([]);
        setErr(navigator.onLine ? 'Search failed. Please try again.' : 'Search needs an internet connection.');
      } finally { setBusy(false); }
    }, 350);
    return () => clearTimeout(id);
  }, [q]);

  const open = busy || err || res.length > 0;
  return (
    <div className="relative w-full max-w-md">
      <label htmlFor="city" className="sr-only">Search for a city</label>
      <input
        id="city" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city…" autoComplete="off"
        className="w-full rounded-xl bg-white/80 px-4 py-2 text-sm ring-1 ring-black/10 placeholder:text-slate-400 dark:bg-slate-800/70 dark:ring-white/10"
      />
      {open && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/10 dark:bg-slate-800 dark:ring-white/10">
          {busy && <li className="muted px-4 py-2 text-sm">Searching…</li>}
          {!busy && err && <li className="muted px-4 py-2 text-sm">{err}</li>}
          {res.map((p) => (
            <li key={p.id}>
              <button className="w-full px-4 py-2 text-left text-sm hover:bg-sky-50 dark:hover:bg-slate-700" onClick={() => { onPick(p); setQ(''); setRes([]); }}>
                {p.name} <span className="muted">{[p.admin1, p.country].filter(Boolean).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
