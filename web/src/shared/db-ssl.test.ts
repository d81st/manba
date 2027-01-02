import { X509Certificate } from "node:crypto";
import pg from "pg";
import { afterEach, expect, test, vi } from "vitest";
import { databaseConnection } from "./db-ssl.mjs";

afterEach(() => vi.unstubAllEnvs());

const ADDRESS = "postgres://u:p@db.example/manba";

test("the root of Supabase is readable and lasts a year more", () => {
  const { ssl } = databaseConnection(`${ADDRESS}?sslmode=require`);
  const root = new X509Certificate(ssl?.ca.at(-1) ?? "");
  expect(root.subject).toContain("Supabase Root 2021 CA");
  expect(root.verify(root.publicKey)).toBe(true);
  expect(Date.parse(root.validTo)).toBeGreaterThan(Date.now() + 365 * 86_400_000);
});

// What pg itself makes of the address, not only what is handed to it.
test.each(["?sslmode=require", "?sslmode=no-verify", "?sslmode=require&uselibpqcompat=true", "?channel_binding=require&sslmode=require", ""])(
  "the database proves who it is, whatever the address says: %s",
  (query) => {
    vi.stubEnv("DATABASE_SSL", query ? "false" : "true");
    const { connectionParameters } = new pg.Client(databaseConnection(ADDRESS + query)) as unknown as {
      connectionParameters: { ssl: { ca?: string[]; rejectUnauthorized?: boolean }; database: string };
    };
    expect(connectionParameters.ssl.ca?.length).toBeGreaterThan(1);
    expect(connectionParameters.ssl.rejectUnauthorized).not.toBe(false);
    expect(connectionParameters.database).toBe("manba");
  },
);

test("a local database is reached without encryption", () => {
  vi.stubEnv("DATABASE_SSL", "false");
  expect(databaseConnection(ADDRESS)).toEqual({ connectionString: ADDRESS, ssl: undefined });
  expect(databaseConnection(`${ADDRESS}?sslmode=disable`).ssl).toBeUndefined();
});
