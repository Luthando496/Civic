import { z } from "zod";
import { displayName } from "@/features/auth/schema";

export const profileSchema = z.object({
  displayName,
  suburb: z
    .string()
    .trim()
    .max(80, "Use at most 80 characters.")
    .transform((value) => value || null),
});
