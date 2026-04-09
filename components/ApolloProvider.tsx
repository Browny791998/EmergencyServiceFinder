"use client";

import { ApolloProvider } from "@apollo/client/react";
import { makeApolloClient } from "@/lib/apolloClient";
import { useMemo } from "react";

export default function ApolloClientProvider({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => makeApolloClient(), []);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
