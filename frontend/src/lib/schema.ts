import * as yup from "yup";

// Validation schema for the patient form — defines all fields, their types, and default values.
// This ensures the form data is always in the right shape on the frontend.
export const patientFormSchema = yup.object({
  // Personal
  first_name: yup.string().default(""),
  last_name: yup.string().default(""),
  date_of_birth: yup.string().default(""),
  gender: yup.string().default(""),
  phone: yup.string().default(""),
  email: yup.string().email("Invalid email").default(""),

  // Address
  street_address: yup.string().default(""),
  city: yup.string().default(""),
  state: yup.string().default(""),
  zip_code: yup.string().default(""),

  // Insurance
  has_insurance: yup.boolean().nullable().default(null),
  insurance_provider: yup.string().default(""),
  policy_number: yup.string().default(""),
  group_number: yup.string().default(""),

  // Medical
  reason_for_visit: yup.string().default(""),
  allergies: yup.string().default(""),
  current_medications: yup.string().default(""),
  pre_existing_conditions: yup.string().default(""),

  // Emergency Contact
  emergency_contact_name: yup.string().default(""),
  emergency_contact_relationship: yup.string().default(""),
  emergency_contact_phone: yup.string().default(""),

  // Proxy
  is_proxy: yup.boolean().nullable().default(null),
  proxy_first_name: yup.string().default(""),
  proxy_last_name: yup.string().default(""),
  proxy_relationship: yup.string().default(""),
  proxy_phone: yup.string().default(""),
});

// TypeScript type generated from the schema — gives us type safety for all form fields
export type PatientFormData = yup.InferType<typeof patientFormSchema>;

// Default values for the form (all empty) — used when initializing the form
export const defaultValues: PatientFormData = patientFormSchema.getDefault();
