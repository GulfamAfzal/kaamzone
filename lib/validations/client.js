import { z } from "zod";
import { fullName, phoneNumber, cnicNumber, location, payment, refineAccount } from "./shared.js";

// Same identity and payout rules as workers (BE-04, BE-05).
export const ClientProfileSchema = z.object({
  fullName,
  cnicNumber,
  phoneNumber,
  ...payment,
  ...location,
}).superRefine(refineAccount);
