/**
 * The rules for a new report. The server action checks these, and the database
 * checks them again (lengths, category, bounding box, daily limit).
 */
import { z } from "zod";

/** A rough box around South Africa. Same numbers as `create_report` in the database. */
export const SA_BOUNDS = { latMin: -35.0, latMax: -21.5, lngMin: 16.0, lngMax: 33.5 } as const;

const coordinate = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, "Choose the location on the map.")
    .transform(Number)
    .pipe(z.number({ error: "Choose the location on the map." }).finite().min(min, label).max(max, label));

export const createReportSchema = z.object({
  title: z.string().trim().min(5, "Use at least 5 characters.").max(100, "Use at most 100 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Please describe the problem in at least 20 characters.")
    .max(2000, "Use at most 2000 characters."),
  category: z.string().trim().min(1, "Choose a category.").max(60),
  suburb: z
    .string()
    .trim()
    .max(80, "Use at most 80 characters.")
    .transform((value) => (value === "" ? null : value)),
  lat: coordinate(SA_BOUNDS.latMin, SA_BOUNDS.latMax, "The location must be inside South Africa."),
  lng: coordinate(SA_BOUNDS.lngMin, SA_BOUNDS.lngMax, "The location must be inside South Africa."),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
