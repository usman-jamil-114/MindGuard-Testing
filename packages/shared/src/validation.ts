import { z } from "zod";
import { CONSENT_TYPES } from "./consents";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/\d/, "Include a number");

export const registerSchema = z.object({
  role: z.enum(["STUDENT", "COUNSELOR"]),
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: passwordSchema,
  term: z.enum(["FA", "SP"]).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  program: z.string().trim().toUpperCase().max(10).optional(),
  rollNo: z.string().trim().max(6).optional(),
  consents: z.array(z.enum(CONSENT_TYPES)).default([]),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const onboardingSchema = registerSchema.pick({ role: true, term: true, year: true, program: true, rollNo: true, consents: true });
export type OnboardingInput = z.infer<typeof onboardingSchema>;
