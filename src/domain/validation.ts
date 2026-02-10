import { z } from "zod";

const addressLine = z.string().min(1).max(35);
const countryCode = z.string().length(2).toUpperCase();
const stateCode = z.string().min(1).max(3).optional();
const postalCode = z.string().min(1).max(9);

export const addressSchema = z.object({
  name: z.string().max(35).optional(),
  addressLine1: addressLine,
  addressLine2: addressLine.optional(),
  addressLine3: addressLine.optional(),
  city: z.string().min(1).max(30),
  stateProvinceCode: stateCode,
  postalCode,
  countryCode,
  residential: z.boolean().optional(),
});

export const packageSchema = z.object({
  lengthInches: z.number().positive().finite(),
  widthInches: z.number().positive().finite(),
  heightInches: z.number().positive().finite(),
  weightLbs: z.number().positive().finite(),
});

export const rateRequestSchema = z.object({
  origin: addressSchema,
  destination: addressSchema,
  package: packageSchema,
  serviceLevel: z.string().min(1).max(10).optional(),
});

export type ValidatedRateRequest = z.infer<typeof rateRequestSchema>;
