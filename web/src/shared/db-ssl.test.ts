import { X509Certificate } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { databaseSsl } from "./db-ssl.mjs";

afterEach(() => vi.unstubAllEnvs());

test("the database proves who it is; the root of Supabase is readable and lasts a year more", () => {
  vi.stubEnv("DATABASE_SSL", "true");
  const ssl = databaseSsl();
  expect(Object.keys(ssl ?? {})).toEqual(["ca"]);
  const root = new X509Certificate(ssl?.ca.at(-1) ?? "");
  expect(root.subject).toContain("Supabase Root 2021 CA");
  expect(root.verify(root.publicKey)).toBe(true);
  expect(Date.parse(root.validTo)).toBeGreaterThan(Date.now() + 365 * 86_400_000);
  vi.stubEnv("DATABASE_SSL", "false");
  expect(databaseSsl()).toBeUndefined();
});
