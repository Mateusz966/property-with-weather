import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as lambda from "aws-cdk-lib/aws-lambda";

export const createPropertyLambda = (
  scope: Construct,
  table: dynamodb.Table
) => {
  const propertyLambda = new NodejsFunction(scope, "property", {
    runtime: lambda.Runtime.NODEJS_22_X,
    handler: "handler",
    entry: "functions/property.ts",
  });

  table.grantReadData(propertyLambda);
  propertyLambda.addEnvironment("PROPERTY_TABLE_NAME", table.tableName);

  return propertyLambda;
};
