import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

export const db = drizzle(
  process.env.NODE_ENV === 'development'
    ? 'postgres://appuser:apppass@localhost:5432/appdb'
    : process.env.DATABASE_URL!,
);

export { schema };
