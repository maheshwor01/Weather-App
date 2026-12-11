export type N = number | null;
export type Unit = 'C' | 'F';

export interface Place { id: string; name: string; country?: string; admin1?: string; lat: number; lon: number }

export interface Weather {
  timezone: string;
  fetchedAt: number;
  current: {
    time: string; temperature_2m: N; relative_humidity_2m: N; apparent_temperature: N; is_day: number;
    precipitation: N; weather_code: number; pressure_msl: N; wind_speed_10m: N; wind_direction_10m: N; wind_gusts_10m: N;
  };
  hourly: {
    time: string[]; temperature_2m: N[]; precipitation_probability: N[]; precipitation: N[];
    wind_speed_10m: N[]; relative_humidity_2m: N[]; weather_code: N[]; visibility: N[]; uv_index: N[]; pressure_msl?: N[];
  };
  daily: {
    time: string[]; weather_code: N[]; temperature_2m_max: N[]; temperature_2m_min: N[]; sunrise: string[]; sunset: string[];
    uv_index_max: N[]; precipitation_sum: N[]; precipitation_probability_max: N[]; wind_speed_10m_max: N[];
  };
}
export interface Air { us_aqi: N; pm10: N; pm2_5: N }
export interface Bundle { weather: Weather; air: Air | null; stale: boolean }
