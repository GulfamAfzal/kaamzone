import { z } from "zod";
import { SKILLS } from "../data/skills.js";
import { fullName, phoneNumber, cnicNumber, location, payment, refineAccount } from "./shared.js";

export const WorkerProfileSchema = z.object({
  fullName,
  phoneNumber,
  cnicNumber,
  ...location,
  skills: z.array(z.enum(SKILLS)).min(1, "Select at least one skill."),
  ...payment,
  bio: z.string().trim().min(20, "Bio must be at least 20 characters.").max(500, "Bio must be at most 500 characters."),
}).superRefine(refineAccount);
