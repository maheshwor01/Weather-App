import { dayName, tmp } from '../lib/format';
import type { Prediction } from '../lib/insights';
import type { Unit } from '../types';

export function PredictionTab({ pred, unit }: { pred: Prediction | null; unit: Unit }) {
  return (
    <div className="space-y-4">
      <section className="card">
        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Real forecast data</span>
        <h3 className="mt-2 font-semibold">14-day outlook</h3>
        {pred ? (
          <ul className="mt-2 space-y-1 text-sm">
            <li>🌧️ {pred.wetDays} day{pred.wetDays === 1 ? '' : 's'} with a 50%+ chance of rain; about {pred.rainTotal.toFixed(0)} mm expected in total.</li>
            {pred.hot && <li>🔥 Warmest day: {dayName(pred.hot.date, 1)} at {tmp(pred.hot.v, unit)}{unit}.</li>}
            {pred.cold && <li>❄️ Coolest night: {dayName(pred.cold.date, 1)} at {tmp(pred.cold.v, unit)}{unit}.</li>}
          </ul>
        ) : <p className="muted mt-1 text-sm">Not enough forecast data to summarise.</p>}
      </section>
      <section className="card">
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Experimental · statistical trend · low confidence</span>
        <h3 className="mt-2 font-semibold">Beyond the forecast</h3>
        {pred ? (
          <>
            <p className="muted mt-1 text-sm">
              A least-squares line fitted to the 14-day mean temperatures (trend {pred.slope >= 0 ? '+' : ''}{(pred.slope * (unit === 'F' ? 1.8 : 1)).toFixed(2)}°{unit}/day) and extended 3 days. This is a simple extrapolation, not a weather model; treat it as a rough guide only.
            </p>
            <ul className="mt-2 divide-y divide-black/5 text-sm dark:divide-white/10">
              {pred.points.map((p) => (
                <li key={p.date} className="flex justify-between py-2">
                  <span>{new Date(`${p.date}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  <span>≈ {tmp(p.temp, unit)}{unit} <span className="muted">±{Math.round(p.band * (unit === 'F' ? 1.8 : 1))}°</span></span>
                </li>
              ))}
            </ul>
            <p className="muted mt-2 text-xs">No rainfall or wind is predicted beyond the forecast window.</p>
          </>
        ) : <p className="muted mt-1 text-sm">Not enough forecast data to fit a trend.</p>}
      </section>
    </div>
  );
}
