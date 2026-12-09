import stats from './data/stats.json';

export type CityStat = (typeof stats.cities)[number];

export const cities: CityStat[] = stats.cities;
export const bySlug: Record<string, CityStat> = Object.fromEntries(
  stats.cities.map((city) => [city.slug, city]),
);
export const gistemp = stats.gistemp;

export const fmt = (value: number, digits = 1): string => value.toFixed(digits);
export const pct = (value: number): string => `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
