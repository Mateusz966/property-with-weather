import { WeatherStackService } from "../infra/weather-stack/weather-stack.service";
import { getSecretCached } from "./get-secret";

let instance: WeatherStackService | null = null;

export async function getWeatherService(): Promise<WeatherStackService> {
  if (instance) return instance;
  const arn = process.env.WEATHERSTACK_SECRET_ARN!;
  const key = await getSecretCached(arn);
  instance = new WeatherStackService(key);
  return instance;
}
