export type WeatherSnapshot = {
  weatherData: Record<string, unknown>;
  lat: number;
  lon: number;
};

export interface WeatherService {
  getCurrentWeather(zipCode: string): Promise<WeatherSnapshot>;
}
