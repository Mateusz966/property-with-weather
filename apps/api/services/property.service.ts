import { randomUUID } from "node:crypto";
import {
  PropertListQueryPayload,
  PropertyRepository,
} from "../domain/property";
import { WeatherService } from "../domain/weather";
import { CreatePropertyDto } from "../validation/create-property.schema";

export class PropertyService {
  constructor(
    private repo: PropertyRepository,
    private weather?: WeatherService
  ) {}

  get(id: string) {
    return this.repo.get(id);
  }

  list(payload: PropertListQueryPayload) {
    return this.repo.list(payload);
  }

  async create(payload: CreatePropertyDto) {
    if (!this.weather) {
      throw new Error("Weather service is not available");
    }

    const { city, state, zipCode, street } = payload;

    const { weatherData, lat, lon } =
      await this.weather.getCurrentWeather(zipCode);

    const now = new Date().toISOString();
    return this.repo.create({
      id: randomUUID(),
      city,
      street,
      state,
      zipCode,
      lat,
      long: lon,
      weatherData,
      createdAt: now,
      allPK: "ALL",
    });
  }

  delete(id: string) {
    return this.repo.delete(id);
  }
}
