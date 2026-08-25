import { createDatabase } from "@/db/client";
import type { CommerceRepository } from "@/server/commerce-repository";
import { MemoryCommerceStore } from "@/server/memory-store";
import { PostgresCommerceRepository } from "@/server/postgres-commerce-repository";

let repository: CommerceRepository | undefined;

export function getCommerceRepository(): CommerceRepository {
  if (repository) return repository;

  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    repository = new PostgresCommerceRepository(createDatabase(databaseUrl));
    return repository;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production; refusing to use non-durable commerce state.");
  }

  repository = new MemoryCommerceStore();
  return repository;
}

