import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
  DeleteItemCommand,
  QueryCommand,
  QueryCommandInput,
} from "@aws-sdk/client-dynamodb";
import { marshall, unmarshall } from "@aws-sdk/util-dynamodb";
import {
  PropertListQueryPayload,
  Property,
  PropertyListResponse,
  PropertyRepository,
} from "../../domain/property";
import { decodeToken, encodeToken } from "../../shared/pagination";

export class PropertyDynamoRepo implements PropertyRepository {
  constructor(
    private db: DynamoDBClient,
    private table: string
  ) {}

  async get(id: string) {
    const out = await this.db.send(
      new GetItemCommand({
        TableName: this.table,
        Key: marshall({ id }),
      })
    );
    return out.Item ? (unmarshall(out.Item) as Property) : null;
  }

  async create(p: Property) {
    const item = { ...p, allPK: "ALL" as const };
    await this.db.send(
      new PutItemCommand({
        TableName: this.table,
        Item: marshall(item, { removeUndefinedValues: true }),
      })
    );
    return item;
  }

  async delete(id: string) {
    await this.db.send(
      new DeleteItemCommand({
        TableName: this.table,
        Key: marshall({ id }),
      })
    );
    return true;
  }

  async list(input: PropertListQueryPayload): Promise<PropertyListResponse> {
    const limit = input.limit ?? 20;
    const dir = input.sortDirection ?? "DESC";

    const startKey = decodeToken(
      input.nextToken
    ) as QueryCommandInput["ExclusiveStartKey"];

    let IndexName: string | undefined;
    let KeyConditionExpression: string | undefined;
    let ExpressionAttributeNames: Record<string, string> | undefined;
    const eavJs: Record<string, any> = {};
    let FilterExpression: string | undefined;

    if (input.filter?.state) {
      IndexName = "GSI_ByState";
      KeyConditionExpression = "#pk = :pk";
      ExpressionAttributeNames = { "#pk": "state" };
      eavJs[":pk"] = input.filter.state;

      if (input.filter.city) {
        FilterExpression = "#city = :city";
        ((ExpressionAttributeNames["#city"] = "city"),
          (eavJs[":city"] = input.filter.city));
      }
      if (input.filter.zipCode) {
        FilterExpression = FilterExpression
          ? `${FilterExpression} AND #zip = :zip`
          : "#zip = :zip";
        ((ExpressionAttributeNames["#zip"] = "zipCode"),
          (eavJs[":zip"] = input.filter.zipCode));
      }
    } else if (input.filter?.city) {
      IndexName = "GSI_ByCity";
      KeyConditionExpression = "#pk = :pk";
      ExpressionAttributeNames = { "#pk": "city" };
      eavJs[":pk"] = input.filter.city;

      if (input.filter.zipCode) {
        FilterExpression = "#zip = :zip";
        ((ExpressionAttributeNames["#zip"] = "zipCode"),
          (eavJs[":zip"] = input.filter.zipCode));
      }
    } else if (input.filter?.zipCode) {
      IndexName = "GSI_ByZip";
      KeyConditionExpression = "#pk = :pk";
      ExpressionAttributeNames = { "#pk": "zipCode" };
      eavJs[":pk"] = input.filter.zipCode;
    } else {
      IndexName = "GSI_All";
      KeyConditionExpression = "#pk = :pk";
      ExpressionAttributeNames = { "#pk": "allPK" };
      eavJs[":pk"] = "ALL";
    }

    const out = await this.db.send(
      new QueryCommand({
        TableName: this.table,
        IndexName,
        KeyConditionExpression,
        ExpressionAttributeNames,
        ExpressionAttributeValues: marshall(eavJs, {
          removeUndefinedValues: true,
        }),
        FilterExpression,
        Limit: limit,
        ScanIndexForward: dir === "ASC",
        ExclusiveStartKey: startKey,
      })
    );

    const items = (out.Items ?? []).map((it) => unmarshall(it) as Property);

    return {
      items,
      nextToken: encodeToken(out.LastEvaluatedKey as any),
    };
  }
}
