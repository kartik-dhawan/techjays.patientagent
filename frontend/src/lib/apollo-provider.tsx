"use client";

import { ApolloProvider } from "@apollo/client/react";
import { client } from "@/lib/graphql/client";

// Wraps the entire app with the Apollo GraphQL client so all components can make GraphQL queries
export function ApolloWrapper({ children }: { children: React.ReactNode }) {
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
