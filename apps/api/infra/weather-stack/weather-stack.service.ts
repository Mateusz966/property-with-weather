import { WeatherService } from "../../domain/weather";
import { WeatherstackCurrentWeatherResponse } from "./types";

export class WeatherStackService implements WeatherService {
  constructor(private apiKey: string) {
    console.log("WeatherStackService initialized");
  }

  private async _fetchCurrentWeather(
    zipCode: string
  ): Promise<WeatherstackCurrentWeatherResponse> {
    try {
      const url = `http://api.weatherstack.com/current?access_key=${this.apiKey}&query=${encodeURIComponent(
        zipCode
      )}`;
      const response = await fetch(url);
      const result =
        (await response.json()) as WeatherstackCurrentWeatherResponse;
      return result;
    } catch (error) {
      console.error("Error fetching current weather", error);
      throw error;
    }
  }

  async getCurrentWeather(zipCode: string) {
    const {
      current,
      location: { lat, lon },
    } = await this._fetchCurrentWeather(zipCode);

    return {
      weatherData: current,
      lat,
      lon,
    };
  }
}
