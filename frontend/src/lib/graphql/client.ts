import { ApolloClient, InMemoryCache, HttpLink } from "@apollo/client/core";
import { split } from "@apollo/client/link";
import { GraphQLWsLink } from "@apollo/client/link/subscriptions";
import { getMainDefinition } from "@apollo/client/utilities";
import { createClient } from "graphql-ws";

// Set up connection URLs for the backend
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const WS_URL = API_URL.replace("http", "ws"); // WebSocket URL for real-time subscriptions

// HTTP connection for regular queries and mutations
const httpLink = new HttpLink({ uri: `${API_URL}/graphql` });

// WebSocket connection for real-time subscriptions (only created in the browser, not during server rendering)
const wsLink =
  typeof window !== "undefined"
    ? new GraphQLWsLink(
        createClient({
          url: `${WS_URL}/graphql`,
        })
      )
    : null;

// Smart link that routes subscriptions through WebSocket and everything else through HTTP
const link =
  typeof window !== "undefined" && wsLink
    ? split(
        ({ query }) => {
          const def = getMainDefinition(query);
          return (
            def.kind === "OperationDefinition" &&
            def.operation === "subscription"
          );
        },
        wsLink,
        httpLink
      )
    : httpLink;

// The Apollo GraphQL client used throughout the app for all backend communication
export const client = new ApolloClient({
  link,
  cache: new InMemoryCache(),
});
