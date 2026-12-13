import { sql } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { databaseUrl } from "@/lib/env";
import * as schema from "./schema";

const url =
  databaseUrl() ?? "postgres://user:pass@localhost:5432/placeholder";

export const db = drizzle(neon(url), { schema });
export * from "./schema";

// A guide can be published before its matching glossary term exists.
// Use the outer table name explicitly in this correlated subquery.
export const publicArticlePath = sql<string>`case when articles.type = 'glossary'
  and exists (select 1 from glossary_terms g where g.slug = articles.slug and g.published)
  then '/glossary/' else '/news/' end || articles.slug`;
