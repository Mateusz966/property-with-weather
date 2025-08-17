import type { AppSyncResolverEvent } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PropertyDynamoRepo } from "../infra/dynamo/property-dynamo.repository";
import { PropertyService } from "../services/property.service";
import { getWeatherService } from "../utils/get-weather-service";

const db = new DynamoDBClient({});
const repo = new PropertyDynamoRepo(db, process.env.TABLE_NAME!);

const propertyService = new PropertyService(repo);

type Action = (payload: any) => Promise<any> | any;

const routes: Record<string, Action> = {
  "Query.property": ({ id }) => propertyService.get(id),
  "Query.properties": (payload) => propertyService.list(payload),
  "Mutation.createProperty": async ({ input }) => {
    const weather = await getWeatherService();
    return new PropertyService(repo, weather).create(input);
  },
  "Mutation.deleteProperty": ({ id }) => propertyService.delete(id),
};

export const handler = async (event: AppSyncResolverEvent<any>) => {
  const key = `${event.info.parentTypeName}.${event.info.fieldName}`;
  const action = routes[key];
  if (!action) throw new Error(`No resolver for ${key}`);
  try {
    return await action(event.arguments);
  } catch (err) {
    throw err;
  }
};
