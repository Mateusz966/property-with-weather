import type { AppSyncResolverEvent, Context } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PropertyDynamoRepo } from "../infra/dynamo/property-dynamo.repository";
import { PropertyService } from "../services/property.service";
import { getWeatherService } from "../utils/get-weather-service";
import {
  listPropertiesSchema,
  ListPropertiesQuery,
} from "../validation/list-properties.schema";
import {
  createPropertySchema,
  CreatePropertyDto,
} from "../validation/create-property.schema";
import { parseOrThrow } from "../utils/parse-or-throw";

interface RouteMap {
  "Query.property": { id: string };
  "Query.properties": ListPropertiesQuery;
  "Mutation.createProperty": { input: CreatePropertyDto };
  "Mutation.deleteProperty": { id: string };
}

type RouteKey = keyof RouteMap;

type QueryPropertyHandler = (
  args: RouteMap["Query.property"]
) => Promise<unknown>;
type QueryPropertiesHandler = (
  args: RouteMap["Query.properties"]
) => Promise<unknown>;
type CreatePropertyHandler = (
  args: RouteMap["Mutation.createProperty"]
) => Promise<unknown>;
type DeletePropertyHandler = (
  args: RouteMap["Mutation.deleteProperty"]
) => Promise<unknown>;

const db = new DynamoDBClient({});
const repo = new PropertyDynamoRepo(db, process.env.TABLE_NAME!);
const propertyService = new PropertyService(repo);

const routes = {
  "Query.property": (async ({ id }) => {
    return propertyService.get(id);
  }) satisfies QueryPropertyHandler,

  "Query.properties": (async (args) => {
    const input = parseOrThrow(
      listPropertiesSchema,
      args
    ) as ListPropertiesQuery;
    return propertyService.list(input);
  }) satisfies QueryPropertiesHandler,

  "Mutation.createProperty": (async ({ input }) => {
    const dto = parseOrThrow(createPropertySchema, input) as CreatePropertyDto;
    const weather = await getWeatherService();
    const svc = new PropertyService(repo, weather);
    return svc.create(dto);
  }) satisfies CreatePropertyHandler,

  "Mutation.deleteProperty": (async ({ id }) => {
    return propertyService.delete(id);
  }) satisfies DeletePropertyHandler,
};

export const handler = async (
  event: AppSyncResolverEvent<RouteMap[RouteKey]>,
  context: Context
) => {
  const key =
    `${event.info.parentTypeName}.${event.info.fieldName}` as RouteKey;
  const action = routes[key];

  if (!action) {
    console.error("ResolverNotFound", {
      key,
      awsRequestId: context.awsRequestId,
    });
    throw new Error(`No resolver for ${key}`);
  }

  try {
    return action(event.arguments as any);
  } catch (error) {
    const err = error as Error;
    console.error("ResolverError", {
      key,
      awsRequestId: context.awsRequestId,
      message: err.message,
    });
    throw error;
  }
};
