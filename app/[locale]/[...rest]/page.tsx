import { notFound } from "next/navigation";

/** Every unknown address: status 404, and the localized not-found page drawn in the browser. */
export default function UnknownPage() {
  notFound();
}
