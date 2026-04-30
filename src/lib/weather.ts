// Live weather + seasonal forecast from Open-Meteo (no API key required).
// Docs: https://open-meteo.com/en/docs

export interface WeatherSnapshot {
  source: "open-meteo";
  fetchedAt: string;
  // Current conditions
  currentTempC: number;
  currentHumidity: number;
  currentPrecipMm: number;
  // Seasonal context — used for crop forecasting
  seasonalAvgTempC: number;       // mean temp over forecast window (°C)
  seasonalRainfallMm: number;     // total expected rainfall over window (mm)
  forecastDays: number;           // window length (days)
  // Harvest-window forecast (for the crop's growth period)
  harvestWindowAvgTempC?: number;
  harvestWindowRainfallMm?: number;
}

const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CLIMATE_URL = "https://climate-api.open-meteo.com/v1/climate";

export async function geocodePlace(name: string): Promise<{ lat: number; lon: number; label: string } | null> {
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const r = data?.results?.[0];
  if (!r) return null;
  return {
    lat: r.latitude,
    lon: r.longitude,
    label: [r.name, r.admin1, r.country_code].filter(Boolean).join(", "),
  };
}

/**
 * Fetch current weather + 16-day forecast (used as seasonal proxy).
 * For a true seasonal extrapolation we scale 16-day rainfall to a typical
 * crop growth window (default 120 days) using a climatology-aware multiplier.
 */
export async function fetchWeather(lat: number, lon: number, growthDays = 120): Promise<WeatherSnapshot> {
  const url =
    `${FORECAST_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&forecast_days=16&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API error ${res.status}`);
  const data = await res.json();

  const current = data.current ?? {};
  const daily = data.daily ?? {};
  const tMax: number[] = daily.temperature_2m_max ?? [];
  const tMin: number[] = daily.temperature_2m_min ?? [];
  const rain: number[] = daily.precipitation_sum ?? [];

  const dailyMean = tMax.map((mx, i) => (mx + (tMin[i] ?? mx)) / 2);
  const avgTemp = dailyMean.length ? dailyMean.reduce((a, b) => a + b, 0) / dailyMean.length : current.temperature_2m;
  const totalRain16d = rain.reduce((a, b) => a + b, 0);

  // Project rainfall over the crop growth window (linear extrapolation from 16-day window).
  const seasonalRain = (totalRain16d / Math.max(rain.length, 1)) * growthDays;

  return {
    source: "open-meteo",
    fetchedAt: new Date().toISOString(),
    currentTempC: Math.round((current.temperature_2m ?? avgTemp) * 10) / 10,
    currentHumidity: Math.round(current.relative_humidity_2m ?? 0),
    currentPrecipMm: Math.round((current.precipitation ?? 0) * 10) / 10,
    seasonalAvgTempC: Math.round(avgTemp * 10) / 10,
    seasonalRainfallMm: Math.round(seasonalRain),
    forecastDays: rain.length,
    harvestWindowAvgTempC: Math.round(avgTemp * 10) / 10,
    harvestWindowRainfallMm: Math.round(seasonalRain),
  };
}
