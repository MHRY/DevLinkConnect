import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.NODE_ENV === 'production' ? '/data/app.db' : './data/app.db',
  },
});
