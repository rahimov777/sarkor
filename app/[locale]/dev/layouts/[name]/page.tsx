import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { previewNames, type PreviewName } from "./names";
import { Preview } from "./Preview";

/** Dev-only: each layout shell with placeholder content. 404 in production. */
export const metadata: Metadata = { title: "Sarkor · dev/layouts", robots: { index: false } };

export function generateStaticParams() {
  return previewNames.map((name) => ({ name }));
}

/** Dev page: block instead of streaming, so it also renders in a background tab. */
export const instant = false;

export default async function LayoutPreviewPage(
  props: PageProps<"/[locale]/dev/layouts/[name]">,
) {
  if (process.env.NODE_ENV === "production") notFound();
  const { name } = await props.params;
  if (!(previewNames as readonly string[]).includes(name)) notFound();
  return <Preview name={name as PreviewName} />;
}
