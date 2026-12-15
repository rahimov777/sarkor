import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "@/shared/api/client";
import { deliverySchema } from "@/shared/api/marketplace";

/**
 * POST /deliveries (multipart, 201 Delivery). Never retried: there is no idempotency key, so a
 * failure without a 4xx answer may still have created the delivery.
 */
export const createDelivery = (form: FormData) =>
  apiRequest("/api/deliveries", deliverySchema, { method: "POST", body: form });

/** GET /deliveries/{id}. */
export const deliveryQuery = (id: number) =>
  queryOptions({
    queryKey: ["deliveries", id],
    queryFn: ({ signal }) => apiRequest(`/api/deliveries/${id}`, deliverySchema, { signal }),
  });

/** POST /deliveries/{id}/pickup|handover: multipart, the 4-digit `code` and a required `photo`. */
export const submitDeliveryCode = (id: number, step: "pickup" | "handover", code: string, photo: File) => {
  const form = new FormData();
  form.append("code", code);
  form.append("photo", photo);
  return apiRequest(`/api/deliveries/${id}/${step}`, deliverySchema, { method: "POST", body: form });
};
