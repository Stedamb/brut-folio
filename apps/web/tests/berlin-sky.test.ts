import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseWeather, skyCaption, skyWeather, weatherIcon } from '../src/lib/berlin-sky';
import { GET } from '../src/pages/api/berlin-weather';

describe('skyWeather', () => {
  it('maps clear, rain, snow, fog and storms', () => {
    expect(skyWeather({ weatherCode: 0, cloudCover: 0, windSpeed: 0 })).toMatchObject({ clouds: 0, rain: 0, snow: 0 });
    expect(skyWeather({ weatherCode: 63, cloudCover: 40, windSpeed: 20 })).toMatchObject({ rain: 0.6, clouds: 0.8, wind: 0.5 });
    expect(skyWeather({ weatherCode: 75, cloudCover: 100, windSpeed: 80 })).toMatchObject({ snow: 0.85, rain: 0, wind: 1 });
    expect(skyWeather({ weatherCode: 45, cloudCover: 100, windSpeed: 5 }).fog).toBeGreaterThan(0);
    expect(skyWeather({ weatherCode: 95, cloudCover: 100, windSpeed: 30 }).storm).toBe(1);
  });

  it('treats an unknown code as no precipitation', () => {
    expect(skyWeather({ weatherCode: 42, cloudCover: 50, windSpeed: 10 })).toMatchObject({ rain: 0, snow: 0, fog: 0, clouds: 0.5 });
  });
});

describe('parseWeather', () => {
  it('accepts a reading and rejects anything else', () => {
    expect(parseWeather({ weatherCode: 3, cloudCover: 100, windSpeed: 6.3 })).toEqual({ weatherCode: 3, cloudCover: 100, windSpeed: 6.3 });
    expect(parseWeather({ weatherCode: '3', cloudCover: 100, windSpeed: 6 })).toBeNull();
    expect(parseWeather(null)).toBeNull();
  });

  it('keeps the temperature when there is one', () => {
    expect(parseWeather({ weatherCode: 0, cloudCover: 0, windSpeed: 2, temperature: -3.4 })?.temperature).toBe(-3.4);
    expect(parseWeather({ weatherCode: 0, cloudCover: 0, windSpeed: 2, temperature: 'cold' })).not.toHaveProperty('temperature');
  });
});

describe('weatherIcon and skyCaption', () => {
  it('draws the WMO code as an ASCII icon', () => {
    expect(weatherIcon(0)).toBe('-O-');
    expect(weatherIcon(48)).toBe('===');
    expect(weatherIcon(63)).toBe('~//');
    expect(weatherIcon(99)).toBe('~/\\/');
  });

  it('prints Berlin time, the icon and the temperature', () => {
    const night = new Date('2026-12-05T22:04:00Z'); // 23:04 in Berlin
    expect(skyCaption(night, { weatherCode: 45, cloudCover: 100, windSpeed: 3, temperature: 2.6 })).toBe('Berlin 23:04 · === 3°C');
    expect(skyCaption(night, { weatherCode: 0, cloudCover: 0, windSpeed: 3 })).toBe('Berlin 23:04 · -O-');
    expect(skyCaption(new Date('2026-12-05T11:00:00Z'), { weatherCode: 0, cloudCover: 0, windSpeed: 3, temperature: -0.4 })).toBe('Berlin 12:00 · -O- 0°C');
    expect(skyCaption(night, null)).toBe('Berlin 23:04');
  });
});

describe('GET /api/berlin-weather', () => {
  afterEach(() => vi.restoreAllMocks());
  const call = () => {
    const cache = { set: vi.fn() };
    return { cache, response: GET({ cache } as never) as Promise<Response> };
  };

  it('returns the current weather and caches it for 15 minutes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({ current: { weather_code: 61, cloud_cover: 90, wind_speed_10m: 12, temperature_2m: 4.2 } }),
    );
    const { cache, response } = call();
    expect(await (await response).json()).toEqual({ weatherCode: 61, cloudCover: 90, windSpeed: 12, temperature: 4.2 });
    expect(cache.set).toHaveBeenCalledWith({ maxAge: 900, swr: 900 });
  });

  it('returns 502 without caching when Open-Meteo fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('down', { status: 503 }));
    const { cache, response } = call();
    expect((await response).status).toBe(502);
    expect(cache.set).toHaveBeenCalledWith(false);
  });
});
