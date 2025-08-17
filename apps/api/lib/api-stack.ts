import * as cdk from "aws-cdk-lib";
import * as appsync from "aws-cdk-lib/aws-appsync";
import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as secrets from "aws-cdk-lib/aws-secretsmanager";
import { createPropertyLambda } from "./lambdas/property.lambda";

export class ApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const api = new appsync.GraphqlApi(this, "property-with-weather-api", {
      name: "property-with-weather-api",
      authorizationConfig: {
        defaultAuthorization: {
          authorizationType: appsync.AuthorizationType.API_KEY,
        },
      },
      xrayEnabled: true,
      definition: appsync.Definition.fromSchema(
        appsync.SchemaFile.fromAsset("schema.graphql")
      ),
    });

    const secretParam = new cdk.CfnParameter(this, "WeatherstackKeyValue", {
      noEcho: true,
      type: "String",
      description: "Weatherstack API key",
    });

    const weatherstackSecret = new secrets.Secret(this, "WeatherstackKey", {
      secretName: "weatherstack/api-key",
      secretStringValue: cdk.SecretValue.cfnParameter(secretParam),
    });

    const properties = new dynamodb.Table(this, "Properties", {
      tableName: "properties",
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY, // DEV
    });

    properties.addGlobalSecondaryIndex({
      indexName: "GSI_ByState",
      partitionKey: { name: "state", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
    properties.addGlobalSecondaryIndex({
      indexName: "GSI_ByCity",
      partitionKey: { name: "city", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
    properties.addGlobalSecondaryIndex({
      indexName: "GSI_ByZip",
      partitionKey: { name: "zipCode", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    properties.addGlobalSecondaryIndex({
      indexName: "GSI_All",
      partitionKey: { name: "allPK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    const propertyLambda = createPropertyLambda(this, properties);

    propertyLambda.addEnvironment("TABLE_NAME", properties.tableName);
    propertyLambda.addEnvironment(
      "WEATHERSTACK_SECRET_ARN",
      weatherstackSecret.secretArn
    );
    properties.grantReadWriteData(propertyLambda);
    weatherstackSecret.grantRead(propertyLambda);

    const ds = api.addLambdaDataSource("PropertyDS", propertyLambda);

    // Query
    ds.createResolver("QueryPropertyResolver", {
      typeName: "Query",
      fieldName: "property",
    });
    ds.createResolver("QueryPropertiesResolver", {
      typeName: "Query",
      fieldName: "properties",
    });

    // Mutation
    ds.createResolver("MutationCreatePropertyResolver", {
      typeName: "Mutation",
      fieldName: "createProperty",
    });
    ds.createResolver("MutationDeletePropertyResolver", {
      typeName: "Mutation",
      fieldName: "deleteProperty",
    });

    // Outputs
    new cdk.CfnOutput(this, "GraphQLAPIURL", {
      value: api.graphqlUrl,
    });

    new cdk.CfnOutput(this, "GraphQLAPIKey", {
      value: api.apiKey || "",
    });

    new cdk.CfnOutput(this, "Stack Region", {
      value: this.region,
    });
  }
}
