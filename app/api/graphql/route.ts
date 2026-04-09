import { ApolloServer } from "@apollo/server";
import { startServerAndCreateNextHandler } from "@as-integrations/next";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { typeDefs } from "@/lib/schema";
import { resolvers } from "@/lib/resolvers";

export interface GraphQLContext {
  userId?: string;
}

const server = new ApolloServer<GraphQLContext>({ typeDefs, resolvers });

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
}

const handler = startServerAndCreateNextHandler<NextRequest, GraphQLContext>(server, {
  context: async () => {
    const session = await getServerSession(authOptions);
    return {
      userId: (session?.user as SessionUser | undefined)?.id ?? undefined,
    };
  },
});

export async function GET(req: NextRequest) {
  return handler(req);
}

export async function POST(req: NextRequest) {
  return handler(req);
}
