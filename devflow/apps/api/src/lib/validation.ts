import type { z } from "zod";
import { Errors } from "./errors.js";

export function parseInput<T extends z.ZodTypeAny>(
  schema: T,
  value: unknown,
): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw Errors.validation(
      "The submitted data is invalid.",
      result.error.flatten(),
    );
  }
  return result.data;
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function uniqueSlug(base: string): string {
  const slug = slugify(base) || "workspace";
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${slug}-${suffix}`;
}
