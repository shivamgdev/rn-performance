import {
  ApolloClient,
  InMemoryCache,
  HttpLink,
  from,
  Reference,
} from "@apollo/client";

const httpLink = new HttpLink({ uri: "https://rickandmortyapi.com/graphql" });

export const client = new ApolloClient({
  link: from([httpLink]),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          characters: {
            keyArgs: ["filter"], // merge pages for same filter
            merge(
              existing = {
                results: [] as any[],
                info: { next: null as number | null },
              },
              incoming: {
                results?: any[];
                info?: { next: number | null };
                __typename?: string;
              }
            ) {
              const prev = existing?.results ?? [];
              const next = incoming?.results ?? [];

              // existing entries are usually References too
              const seen = new Set<string>(
                prev.map((r: any) => (r?.__ref ? r.__ref : r?.id))
              );

              const merged = [...prev];
              for (const r of next) {
                const key = r?.__ref ? r.__ref : r?.id;
                if (!key) continue;
                if (!seen.has(key)) {
                  seen.add(key);
                  merged.push(r);
                }
              }

              return {
                __typename: incoming?.__typename,
                ...incoming,
                results: merged,
              };
            },
            // optional; you can remove this and let Apollo read default
            read(existing) {
              return existing;
            },
          },
        },
      },
      Character: { keyFields: ["id"] },
    },
  }),
});
