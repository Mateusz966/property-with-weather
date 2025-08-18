# Property with Weather API


This project is an AWS CDK + TypeScript backend that exposes a **GraphQL API** via **AWS AppSync**.  
It allows you to manage property records and automatically fetches **current weather data** from the [Weatherstack API](https://weatherstack.com) when a new property is created.  


---


## Features


- Query all properties with filtering (by city, state, zip) and sorting by creation date.
- Query details of a single property.
- Create a property → weather data (current conditions, lat, long) is fetched automatically.
- Delete a property.
- Strong validation with [Zod](https://zod.dev).
- Infrastructure defined with AWS CDK (DynamoDB, AppSync, Lambda, Secrets Manager).
- Unit tests with Jest.


---


## Local Development


Since the API relies on **AWS AppSync**, there is **no local GraphQL server**.  
Development is done in two layers:


1. **Unit testing locally**  
   - Run:
     ```bash
     npm run test
     ```
   - This verifies repositories, services, and adapters without needing AWS.


2. **Cloud testing**  
   - Deploy the stack to your AWS account:
     ```bash
     npx cdk deploy --parameters WeatherstackKeyValue=YOUR_WEATHERSTACK_KEY
     ```
   - After deployment you’ll see CloudFormation outputs:
     - `GraphQLAPIURL` → the API endpoint
     - `GraphQLAPIKey` → API key for authorization
   - Use these values in [AWS AppSync Console](https://console.aws.amazon.com/appsync/home), Postman, or Insomnia to run queries/mutations.


---


## Example Queries & Mutations


### Create Property
```graphql
mutation {
  createProperty(input: {
    city: "Fountain Hills",
    street: "15528 E Golden Eagle Blvd",
    state: "AZ",
    zipCode: "85268"
  }) {
    id
    city
    state
    zipCode
    lat
    long
    weatherData
    createdAt
  }
}





