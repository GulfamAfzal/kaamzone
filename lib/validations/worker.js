import { z } from "zod";

export const WorkerProfileSchema = z.object({
  fullName: z.string().min(3, "Full name is required."),
  phoneNumber: z.string().regex(/^03\d{9}$/, "Invalid format. Use 03XXXXXXXXX"),
  
  // Mandatory 13-digit CNIC Number
  cnicNumber: z.string().regex(/^\d{13}$/, "CNIC must be exactly 13 digits without dashes."),
  
  // Geography
  province: z.string().min(1, "Required"),
  district: z.string().min(1, "Required"),
  tehsil: z.string().min(1, "Required"),
  
  // Expertise
  skills: z.array(z.string()).min(1, "Select at least one skill."),
  
  // Banking Validation
  paymentType: z.enum(["JazzCash", "EasyPaisa", "UPaisa", "Bank"]),
  accountNumber: z.string().min(10).max(34),
  
  bio: z.string().min(20, "Bio should be descriptive.").max(500),
}).superRefine((data, ctx) => {
  if (["JazzCash", "EasyPaisa", "UPaisa"].includes(data.paymentType) && !/^03\d{9}$/.test(data.accountNumber)) {
    ctx.addIssue({ code: "custom", path: ["accountNumber"], message: "Wallet must be 11 digits starting with 03" });
  }
  if (data.paymentType === "Bank" && !/^[A-Za-z0-9 -]{10,34}$/.test(data.accountNumber)) {
    ctx.addIssue({ code: "custom", path: ["accountNumber"], message: "Enter a valid bank account or IBAN" });
  }
});
