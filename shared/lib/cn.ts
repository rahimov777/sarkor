type ClassValue = string | false | null | undefined;

/**
 * Joins class names and skips falsy values. It does NOT merge conflicting Tailwind classes
 * (tailwind-merge isn't an approved package), so components must not pass two values
 * for the same property.
 */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
