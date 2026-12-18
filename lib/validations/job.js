import { z } from "zod";
import { JOB_CATEGORIES } from "../data/skills.js";

export const JobPostSchema = z.object({
  title: z.string().trim()
    .min(5, "Title must be at least 5 characters.")
    .max(80, "Title must be at most 80 characters."),
  category: z.enum(JOB_CATEGORIES, { message: "Choose a category." }),

  province: z.string().min(1, "Province is required."),
  district: z.string().min(1, "District is required."),
  tehsil: z.string().min(1, "Tehsil is required."),

  // Shift and salary (stored as real columns, BE-08)
  workHours: z.coerce.number().int("Use whole hours.").min(1, "Minimum 1 hour.").max(24, "Maximum 24 hours."),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date is required."),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Start time is required."),
  totalDays: z.coerce.number().int("Use whole days.").min(1, "Minimum 1 day.").max(365, "Maximum 365 days."),
  salaryPerDay: z.coerce.number().min(500, "Minimum daily salary is 500 PKR.").max(100000, "Daily salary is too high."),

  urgency: z.enum(["Standard", "Urgent"], { message: "Choose a priority." }),
  description: z.string().trim()
    .min(20, "Description must be at least 20 characters.")
    .max(1000, "Description must be at most 1000 characters."),
});
