/**
 * A delivery draft and its POST /deliveries form, free of React so it can be tested on its own.
 * Only the contract's fields (DeliveryCreateRequest): the board's landmark, sender phone, target
 * district, size and time window have no field there and are left out. The deadline (optional)
 * is left out too until its meaning is confirmed.
 */

export const DESCRIPTION_MAX = 2000;
export const ADDRESS_MAX = 255;
export const NAME_MAX = 100;

export type DeliveryDraft = {
  description: string;
  fromDistrict: number | null;
  fromAddress: string;
  toAddress: string;
  recipientName: string;
  /** The 9 national digits, without +992. */
  recipientPhone: string;
  /** Whole somoni. */
  declaredValue: number | null;
  /** Whole somoni; empty = couriers propose. */
  budget: number | null;
  photo: File | null;
};

export const emptyDeliveryDraft = (): DeliveryDraft => ({
  description: "",
  fromDistrict: null,
  fromAddress: "",
  toAddress: "",
  recipientName: "",
  recipientPhone: "",
  declaredValue: null,
  budget: null,
  photo: null,
});

/** The contract's field names, so backend field errors land on the same fields. */
export type DeliveryField =
  | "description"
  | "from_district"
  | "from_address"
  | "to_address"
  | "recipient_name"
  | "recipient_phone"
  | "declared_value"
  | "budget"
  | "cargo_photo";

export const DELIVERY_FIELDS: readonly DeliveryField[] = [
  "cargo_photo",
  "description",
  "from_district",
  "from_address",
  "to_address",
  "recipient_name",
  "recipient_phone",
  "declared_value",
  "budget",
];

export type DeliveryProblem = "required" | "invalid";

/** Required fields filled, the phone complete; lengths are kept in range by the inputs. */
export function validateDelivery(d: DeliveryDraft): Partial<Record<DeliveryField, DeliveryProblem>> {
  const errors: Partial<Record<DeliveryField, DeliveryProblem>> = {};
  if (!d.photo) errors.cargo_photo = "required";
  if (!d.description.trim()) errors.description = "required";
  else if (d.description.trim().length > DESCRIPTION_MAX) errors.description = "invalid";
  if (d.fromDistrict === null) errors.from_district = "required";
  if (!d.fromAddress.trim()) errors.from_address = "required";
  else if (d.fromAddress.trim().length > ADDRESS_MAX) errors.from_address = "invalid";
  if (!d.toAddress.trim()) errors.to_address = "required";
  else if (d.toAddress.trim().length > ADDRESS_MAX) errors.to_address = "invalid";
  if (!d.recipientName.trim()) errors.recipient_name = "required";
  else if (d.recipientName.trim().length > NAME_MAX) errors.recipient_name = "invalid";
  if (!d.recipientPhone) errors.recipient_phone = "required";
  else if (!/^\d{9}$/.test(d.recipientPhone)) errors.recipient_phone = "invalid";
  if (d.declaredValue === null) errors.declared_value = "required";
  else if (!Number.isInteger(d.declaredValue) || d.declaredValue < 0) errors.declared_value = "invalid";
  if (d.budget !== null && (!Number.isInteger(d.budget) || d.budget <= 0)) errors.budget = "invalid";
  return errors;
}

/** Text fields of the multipart body (the photo goes in as `cargo_photo`). */
export function deliveryFields(d: DeliveryDraft): Record<string, string> {
  const fields: Record<string, string> = {
    description: d.description.trim(),
    from_district: String(d.fromDistrict),
    from_address: d.fromAddress.trim(),
    to_address: d.toAddress.trim(),
    declared_value: String(d.declaredValue),
    recipient_name: d.recipientName.trim(),
    recipient_phone: `+992${d.recipientPhone}`,
  };
  if (d.budget !== null) fields.budget = String(d.budget);
  return fields;
}

export function toDeliveryForm(d: DeliveryDraft): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(deliveryFields(d))) form.append(key, value);
  if (d.photo) form.append("cargo_photo", d.photo);
  return form;
}

/** Backend field errors on the contract's fields; anything else is left to the general message. */
export function deliveryServerErrors(fields: Record<string, string[]>): Partial<Record<DeliveryField, string>> {
  const out: Partial<Record<DeliveryField, string>> = {};
  for (const key of DELIVERY_FIELDS) {
    const first = fields[key]?.[0];
    if (first) out[key] = first;
  }
  return out;
}
