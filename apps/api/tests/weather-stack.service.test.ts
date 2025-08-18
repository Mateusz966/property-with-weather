import { describe, beforeEach, jest, test, expect } from "@jest/globals";
import { WeatherStackService } from "../infra/weather-stack/weather-stack.service";

type FetchMock = jest.MockedFunction<typeof fetch>;

describe("WeatherStackService (infra adapter)", () => {
  let fetchMock: FetchMock;

  beforeEach(() => {
    global.fetch = jest.fn(
      async (_input: string | URL | Request, _init?: RequestInit) =>
        ({
          json: async () => ({ test: 100 }),
        } as Response)
    ) as FetchMock;

    fetchMock = global.fetch as FetchMock;
    if (!fetchMock) {
      global.fetch = jest.fn() as any;
      fetchMock = global.fetch as FetchMock;
    }
    jest.resetAllMocks();
  });

  test("calls Weatherstack with apiKey and ZIP, then maps response", async () => {
    const svc = new WeatherStackService("TEST_KEY");

    const mockJson = {
      current: { temperature: 25, weather_descriptions: ["Sunny"] },
      location: { lat: 33.609, lon: -111.729 },
    };

    fetchMock.mockResolvedValue({
      json: async () => mockJson,
    } as any);

    const out = await svc.getCurrentWeather("85268");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = (fetchMock.mock.calls[0][0] as string) || "";
    expect(url).toContain("http://api.weatherstack.com/current?");
    expect(url).toContain("access_key=TEST_KEY");
    expect(url).toContain("query=85268");

    expect(out).toEqual({
      weatherData: { temperature: 25, weather_descriptions: ["Sunny"] },
      lat: 33.609,
      lon: -111.729,
    });
  });

  test("propagates fetch errors", async () => {
    const svc = new WeatherStackService("TEST_KEY");
    fetchMock.mockRejectedValue(new Error("network down"));

    await expect(svc.getCurrentWeather("10118")).rejects.toThrow(
      "network down"
    );
  });

  test("throws when provider returns malformed payload (no location/current)", async () => {
    const svc = new WeatherStackService("TEST_KEY");
    fetchMock.mockResolvedValue({
      json: async () => ({ foo: "bar" }),
    } as any);

    await expect(svc.getCurrentWeather("00000")).rejects.toBeTruthy();
  });
});
