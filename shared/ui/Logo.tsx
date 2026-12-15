import { cn } from "@/shared/lib/cn";

const SYMBOL_PATH = "M89.2 15H52A27 27 0 0 0 52 69L62.3 51H52A9 9 0 0 1 52 33H78.8Z";

type LogoProps = {
  /** Symbol height in px: 24 in the mobile header (board M08), 36 on the overview board. */
  size?: 22 | 24 | 28 | 36;
  /** Wordmark size class; the mobile header uses 17px (board M08). */
  wordmarkClassName?: string;
  className?: string;
};

/** SARKOR symbol (two interlocking strokes in primary) + "Sarkor" wordmark in 600. */
export function Logo({ size = 24, wordmarkClassName = "text-[17px]", className }: LogoProps) {
  const width = Math.round(((size * 70) / 90) * 10) / 10;
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <svg
        aria-hidden="true"
        viewBox="25 15 70 90"
        width={width}
        height={size}
        className="block shrink-0 fill-primary"
      >
        <path d={SYMBOL_PATH} />
        <path d={SYMBOL_PATH} transform="rotate(180 60 60)" />
      </svg>
      <span
        className={cn(
          "font-semibold tracking-[-0.01em] text-text-primary",
          wordmarkClassName,
        )}
      >
        Sarkor
      </span>
    </span>
  );
}
