// Berlin's weather for the homepage hero: what the current reading means for the scene, and the
// caption. Pure functions, shared by the weather endpoint and the hero script.

export const BERLIN = { latitude: 52.52, longitude: 13.405 };

/** Current weather as the endpoint returns it (Open-Meteo `current`, WMO weather codes). */
export interface BerlinWeather {
  weatherCode: number;
  /** 0–100 %. */
  cloudCover: number;
  /** km/h at 10 m. */
  windSpeed: number;
  /** °C at 2 m; missing from older readings and previews. */
  temperature?: number;
}

/** What the shader draws, each 0–1. */
export interface SkyWeather {
  clouds: number;
  rain: number;
  snow: number;
  fog: number;
  storm: number;
  wind: number;
}

export const CALM_SKY: SkyWeather = { clouds: 0.3, rain: 0, snow: 0, fog: 0, storm: 0, wind: 0.2 };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// Precipitation strength per WMO code: [rain, snow, storm].
const PRECIPITATION: Record<number, [number, number, number]> = {
  51: [0.2, 0, 0], 53: [0.3, 0, 0], 55: [0.4, 0, 0], // drizzle
  56: [0.25, 0, 0], 57: [0.4, 0, 0], // freezing drizzle
  61: [0.4, 0, 0], 63: [0.6, 0, 0], 65: [0.85, 0, 0], // rain
  66: [0.45, 0, 0], 67: [0.8, 0, 0], // freezing rain
  71: [0, 0.3, 0], 73: [0, 0.55, 0], 75: [0, 0.85, 0], 77: [0, 0.3, 0], // snow, grains
  80: [0.45, 0, 0], 81: [0.65, 0, 0], 82: [0.9, 0, 0], // rain showers
  85: [0, 0.5, 0], 86: [0, 0.85, 0], // snow showers
  95: [0.8, 0, 1], 96: [0.85, 0, 1], 99: [0.95, 0, 1], // thunderstorm
};

/** Maps the current weather to the scene's parameters. */
export function skyWeather(weather: BerlinWeather): SkyWeather {
  const [rain, snow, storm] = PRECIPITATION[weather.weatherCode] ?? [0, 0, 0];
  const fog = weather.weatherCode === 45 || weather.weatherCode === 48 ? 0.75 : 0;
  // Precipitation never falls from a clear sky, whatever the cloud cover says.
  const clouds = Math.max(clamp01(weather.cloudCover / 100), rain || snow ? 0.8 : 0);
  return { clouds, rain, snow, fog, storm, wind: clamp01(weather.windSpeed / 40) };
}

/** Reads the endpoint's JSON, or null when it is not a weather reading. */
export function parseWeather(body: unknown): BerlinWeather | null {
  const b = body as Partial<BerlinWeather> | null;
  const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!b || !ok(b.weatherCode) || !ok(b.cloudCover) || !ok(b.windSpeed)) return null;
  const weather: BerlinWeather = { weatherCode: b.weatherCode, cloudCover: b.cloudCover, windSpeed: b.windSpeed };
  if (ok(b.temperature)) weather.temperature = b.temperature;
  return weather;
}

// The WMO code as a small ASCII icon for the hero's caption, by the lowest code of each group.
const ICONS: [number, string][] = [
  [0, '-O-'],
  [1, '-O~'],
  [2, 'O~~'],
  [3, '~~~'],
  [45, '==='],
  [51, '~,,'],
  [61, '~//'],
  [71, '~**'],
  [80, '~//'],
  [85, '~**'],
  [95, '~/\\/'],
];

/** The weather as an ASCII icon, e.g. "===" for fog; unknown codes fall into the group below them. */
export function weatherIcon(code: number): string {
  return ([...ICONS].reverse().find(([from]) => code >= from) ?? ICONS[0])[1];
}

/** The hero's caption: Berlin's time, a weather icon and, when known, the temperature. */
export function skyCaption(date: Date, weather: BerlinWeather | null): string {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  const parts = [`Berlin ${time}`];
  if (weather) {
    let conditions = weatherIcon(weather.weatherCode);
    if (weather.temperature !== undefined) conditions += ` ${Math.round(weather.temperature)}°C`;
    parts.push(conditions);
  }
  return parts.join(' · ');
}
