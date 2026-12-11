import { describe, expect, it } from 'vitest';
import { cleanQuery } from './api';
import { derivedAlerts, predict, recommendations, summary } from './insights';
import type { Weather } from '../types';

interface Opt { temp?: number; rain?: number; precip?: number; wind?: number; code?: number; trend?: number }

function mk(o: Opt = {}): Weather {
  const n = 48, fill = <T,>(v: T, len = n) => Array.from({ length: len }, () => v);
  const days = Array.from({ length: 14 }, (_, k) => `2026-10-${String(4 + k).padStart(2, '0')}`);
  const mean = days.map((_, k) => 20 + (o.trend ?? 0) * k);
  return {
    timezone: 'UTC', fetchedAt: 0,
    current: { time: '2026-10-04T00:15', temperature_2m: o.temp ?? 20, relative_humidity_2m: 50, apparent_temperature: o.temp ?? 20, is_day: 1, precipitation: 0, weather_code: 1, pressure_msl: 1010, wind_speed_10m: 5, wind_direction_10m: 90, wind_gusts_10m: 8 },
    hourly: {
      time: Array.from({ length: n }, (_, k) => `2026-10-04T${String(k % 24).padStart(2, '0')}:00`),
      temperature_2m: fill(o.temp ?? 20), precipitation_probability: fill(o.rain ?? 0), precipitation: fill(o.precip ?? 0),
      wind_speed_10m: fill(o.wind ?? 5), relative_humidity_2m: fill(50), weather_code: fill(o.code ?? 1), visibility: fill(10000), uv_index: fill(2),
    },
    daily: {
      time: days, weather_code: fill(1, 14), temperature_2m_max: mean.map((v) => v + 3), temperature_2m_min: mean.map((v) => v - 3),
      sunrise: days.map((d) => `${d}T06:00`), sunset: days.map((d) => `${d}T18:00`), uv_index_max: fill(2, 14),
      precipitation_sum: fill(0, 14), precipitation_probability_max: fill(o.rain ?? 0, 14), wind_speed_10m_max: fill(10, 14),
    },
  };
}

describe('derivedAlerts', () => {
  it('is empty for calm weather', () => expect(derivedAlerts(mk(), 'C')).toEqual([]));
  it('warns about extreme heat', () => expect(derivedAlerts(mk({ temp: 40 }), 'C').some((a) => a.title === 'Extreme heat' && a.level === 'warning')).toBe(true));
  it('flags thunderstorms', () => expect(derivedAlerts(mk({ code: 95 }), 'C').some((a) => a.title === 'Thunderstorms possible')).toBe(true));
  it('flags strong winds', () => expect(derivedAlerts(mk({ wind: 45 }), 'C').some((a) => a.title === 'Strong winds')).toBe(true));
});

describe('recommendations and summary', () => {
  it('suggests an umbrella when rain is likely', () => expect(recommendations(mk({ rain: 80 }), null).some((r) => r.includes('umbrella'))).toBe(true));
  it('mentions likely rain in the summary', () => expect(summary(mk({ rain: 80 }), 'C')).toContain('Rain is likely'));
  it('warns about poor air quality', () => expect(recommendations(mk(), { us_aqi: 160, pm10: 0, pm2_5: 0 }).some((r) => r.includes('Air quality'))).toBe(true));
});

describe('predict', () => {
  it('recovers a linear warming trend and extends it', () => {
    const p = predict(mk({ trend: 1 }));
    expect(p).not.toBeNull();
    expect(p!.slope).toBeCloseTo(1, 5);
    expect(p!.points[0].temp).toBeCloseTo(34, 5);
    expect(p!.points[0].date).toBe('2026-10-18');
  });
});

describe('cleanQuery', () => {
  it('strips filler words', () => {
    expect(cleanQuery('weather in lahan')).toBe('lahan');
    expect(cleanQuery('Lahan weather')).toBe('Lahan');
    expect(cleanQuery('Pokhara')).toBe('Pokhara');
  });
});
