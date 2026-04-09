"use client";

import { UseFormRegister, UseFormWatch, UseFormGetValues } from "react-hook-form";
import { PatientFormData } from "@/lib/schema";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface PatientFormProps {
  register: UseFormRegister<PatientFormData>;
  watch: UseFormWatch<PatientFormData>;
  getValues: UseFormGetValues<PatientFormData>;
  phase: string;
  onFieldEdit: (field: string, value: string) => void;
}

// A single form input field with a label. When the user manually types and leaves the field,
// it syncs the new value back to the backend so the AI knows about the change.
function Field({
  label,
  name,
  register,
  onBlurSync,
}: {
  label: string;
  name: keyof PatientFormData;
  register: UseFormRegister<PatientFormData>;
  onBlurSync: (field: string, value: string) => void;
}) {
  const reg = register(name);

  return (
    <div className="space-y-1">
      <Label htmlFor={name} className="text-[10px] uppercase tracking-wider text-white/60">
        {label}
      </Label>
      <Input
        id={name}
        {...reg}
        onBlur={(e) => {
          reg.onBlur(e); // keep react-hook-form's onBlur
          const val = e.target.value;
          if (val) {
            onBlurSync(name, val);
          }
        }}
        className="h-8 text-xs text-white bg-white/5 border-white/10 focus:border-white/30 focus:bg-white/8 transition-colors placeholder:text-white/15"
      />
    </div>
  );
}

// Human-friendly labels for each registration phase, shown as a badge on the form
const PHASE_LABELS: Record<string, string> = {
  greeting: "Getting Started",
  proxy_info: "Proxy Details",
  personal_info: "Personal Info",
  contact_info: "Contact",
  address: "Address",
  insurance: "Insurance",
  medical: "Medical",
  emergency_contact: "Emergency",
  summary: "Review",
};

// A group of form fields with a title (e.g. "Personal Information", "Address")
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-[11px] uppercase tracking-[0.12em] text-white/50 font-medium">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {children}
      </div>
    </div>
  );
}

// The full patient registration form. Watches is_proxy and has_insurance to show/hide
// conditional sections (proxy details only if filling for someone else, insurance fields only if insured).
export function PatientForm({ register, watch, getValues, phase, onFieldEdit }: PatientFormProps) {
  const isProxy = watch("is_proxy");
  const hasInsurance = watch("has_insurance");

  return (
    <div className="p-5 space-y-6">
      {/* Form header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">Registration Form</h2>
        <Badge
          variant="outline"
          className="text-[9px] uppercase tracking-widest font-normal border-white/15 text-white/60"
        >
          {PHASE_LABELS[phase] || phase}
        </Badge>
      </div>

      <div className="h-px bg-white/8" />

      {/* Proxy */}
      {isProxy && (
        <>
          <Section title="Guardian / Proxy">
            <Field label="First Name" name="proxy_first_name" register={register} onBlurSync={onFieldEdit} />
            <Field label="Last Name" name="proxy_last_name" register={register} onBlurSync={onFieldEdit} />
            <Field label="Relationship" name="proxy_relationship" register={register} onBlurSync={onFieldEdit} />
            <Field label="Phone" name="proxy_phone" register={register} onBlurSync={onFieldEdit} />
          </Section>
          <div className="h-px bg-white/8" />
        </>
      )}

      {/* Personal */}
      <Section title="Personal Information">
        <Field label="First Name" name="first_name" register={register} onBlurSync={onFieldEdit} />
        <Field label="Last Name" name="last_name" register={register} onBlurSync={onFieldEdit} />
        <Field label="Date of Birth" name="date_of_birth" register={register} onBlurSync={onFieldEdit} />
        <Field label="Gender" name="gender" register={register} onBlurSync={onFieldEdit} />
      </Section>

      {/* Contact */}
      <Section title="Contact">
        <Field label="Phone" name="phone" register={register} onBlurSync={onFieldEdit} />
        <Field label="Email" name="email" register={register} onBlurSync={onFieldEdit} />
      </Section>

      {/* Address */}
      <Section title="Address">
        <div className="col-span-2">
          <Field label="Street" name="street_address" register={register} onBlurSync={onFieldEdit} />
        </div>
        <Field label="City" name="city" register={register} onBlurSync={onFieldEdit} />
        <Field label="State" name="state" register={register} onBlurSync={onFieldEdit} />
        <Field label="Zip" name="zip_code" register={register} onBlurSync={onFieldEdit} />
      </Section>

      <div className="h-px bg-white/8" />

      {/* Insurance */}
      <Section title="Insurance">
        <div className="col-span-2">
          <Label className="text-[10px] uppercase tracking-wider text-white/60">
            Has Insurance
          </Label>
          <Input
            value={hasInsurance === null ? "" : hasInsurance ? "Yes" : "No"}
            className="h-8 text-xs text-white bg-white/5 border-white/10"
            readOnly
          />
        </div>
        {hasInsurance && (
          <>
            <Field label="Provider" name="insurance_provider" register={register} onBlurSync={onFieldEdit} />
            <Field label="Policy #" name="policy_number" register={register} onBlurSync={onFieldEdit} />
            <div className="col-span-2">
              <Field label="Group #" name="group_number" register={register} onBlurSync={onFieldEdit} />
            </div>
          </>
        )}
      </Section>

      {/* Medical */}
      <Section title="Medical">
        <div className="col-span-2">
          <Field label="Reason for Visit" name="reason_for_visit" register={register} onBlurSync={onFieldEdit} />
        </div>
        <div className="col-span-2">
          <Field label="Allergies" name="allergies" register={register} onBlurSync={onFieldEdit} />
        </div>
        <div className="col-span-2">
          <Field label="Current Medications" name="current_medications" register={register} onBlurSync={onFieldEdit} />
        </div>
        <div className="col-span-2">
          <Field label="Pre-existing Conditions" name="pre_existing_conditions" register={register} onBlurSync={onFieldEdit} />
        </div>
      </Section>

      <div className="h-px bg-white/8" />

      {/* Emergency Contact */}
      <Section title="Emergency Contact">
        <Field label="Name" name="emergency_contact_name" register={register} onBlurSync={onFieldEdit} />
        <Field label="Relationship" name="emergency_contact_relationship" register={register} onBlurSync={onFieldEdit} />
        <div className="col-span-2">
          <Field label="Phone" name="emergency_contact_phone" register={register} onBlurSync={onFieldEdit} />
        </div>
      </Section>

      <div className="h-4" />
    </div>
  );
}
