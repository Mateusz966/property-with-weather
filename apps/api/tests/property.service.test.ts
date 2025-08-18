import {
  describe,
  beforeEach,
  afterEach,
  expect,
  test,
  jest,
} from "@jest/globals";
import {
  PropertyRepository,
  Property,
  PropertyListResponse,
} from "../domain/property";
import { WeatherService } from "../domain/weather";
import { PropertyService } from "../services/property.service";
import { CreatePropertyDto } from "../validation/create-property.schema";
import { ListPropertiesQuery } from "../validation/list-properties.schema";

// helpers: fixed time and UUID
const FIXED_ISO = "2024-01-02T03:04:05.000Z";
const FIXED_UUID = "11111111-2222-3333-4444-555555555555";

jest.mock("node:crypto", () => ({
  randomUUID: () => FIXED_UUID,
}));

jest.useFakeTimers().setSystemTime(new Date("2024-01-02T03:04:05.000Z"));

describe("PropertyService", () => {
  let repo: jest.Mocked<PropertyRepository>;
  let weather: jest.Mocked<WeatherService>;

  beforeEach(() => {
    repo = {
      get: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      list: jest.fn(),
    };

    weather = {
      getCurrentWeather: jest.fn(),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  test("create(): should call weather service, build a property and persist via repo", async () => {
    // arrange
    const input: CreatePropertyDto = {
      city: "Fountain Hills",
      street: "15528 E Golden Eagle Blvd",
      state: "AZ",
      zipCode: "85268",
    };

    weather.getCurrentWeather.mockResolvedValue({
      weatherData: { temperature: 25, weather_descriptions: ["Sunny"] },
      lat: 33.609,
      lon: -111.729,
    });

    const svc = new PropertyService(repo, weather);

    repo.create.mockImplementation(async (p: Property) => p);

    const out = await svc.create(input);

    expect(weather.getCurrentWeather).toHaveBeenCalledWith(input.zipCode);

    expect(repo.create).toHaveBeenCalledTimes(1);
    const saved = repo.create.mock.calls[0][0];

    expect(saved).toMatchObject({
      id: FIXED_UUID,
      city: input.city,
      street: input.street,
      state: input.state,
      zipCode: input.zipCode,
      lat: 33.609,
      long: -111.729,
      weatherData: { temperature: 25, weather_descriptions: ["Sunny"] },
      allPK: "ALL",
    });
    expect(new Date(saved.createdAt).toISOString()).toBe(FIXED_ISO);

    // the return value should equal the saved object
    expect(out).toEqual(saved);
  });

  test("create(): should propagate error if weather service fails", async () => {
    const input: CreatePropertyDto = {
      city: "NYC",
      street: "350 5th Ave",
      state: "NY",
      zipCode: "10118",
    };

    const svc = new PropertyService(repo, weather);
    weather.getCurrentWeather.mockRejectedValue(
      new Error("Weatherstack error 104: invalid key")
    );

    await expect(svc.create(input)).rejects.toThrow(
      "Weatherstack error 104: invalid key"
    );
    expect(repo.create).not.toHaveBeenCalled();
  });

  test("get(): should delegate to repo.get", async () => {
    const svc = new PropertyService(repo, weather);
    const sample: Property = {
      id: "p1",
      city: "Los Angeles",
      street: "111 S Grand Ave",
      state: "CA",
      zipCode: "90012",
      lat: 34.0537,
      long: -118.2428,
      weatherData: { temperature: 20 },
      createdAt: FIXED_ISO,
      allPK: "ALL",
    };
    repo.get.mockResolvedValue(sample);

    const out = await svc.get("p1");
    expect(repo.get).toHaveBeenCalledWith("p1");
    expect(out).toEqual(sample);
  });

  test("list(): should delegate to repo.list and return connection object", async () => {
    const svc = new PropertyService(repo, weather);
    const input: ListPropertiesQuery = {
      filter: { state: "CA" },
      limit: 2,
      sortDirection: "DESC",
    };

    const listOut: PropertyListResponse = {
      items: [
        {
          id: "1",
          city: "LA",
          street: "addr1",
          state: "CA",
          zipCode: "90012",
          lat: 1,
          long: 2,
          weatherData: {},
          createdAt: FIXED_ISO,
          allPK: "ALL",
        },
      ],
      nextToken: "tok",
    };

    repo.list.mockResolvedValue(listOut);

    const out = await svc.list(input);
    expect(repo.list).toHaveBeenCalledWith(input);
    expect(out).toEqual(listOut);
  });

  test("delete(): should delegate to repo.delete", async () => {
    const svc = new PropertyService(repo, weather);
    repo.delete.mockResolvedValue(true);

    const ok = await svc.delete("id-123");
    expect(repo.delete).toHaveBeenCalledWith("id-123");
    expect(ok).toBe(true);
  });
});
