/**
 * Conditionally join class names, dropping falsy entries.
 *
 * Deliberately dependency-free. If class *conflict* resolution is ever needed
 * (e.g. variant props that must override a base `px-4`), swap the body for
 * `clsx` + `tailwind-merge` — the call signature is already compatible.
 */
export type ClassValue = string | number | null | undefined | false | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input && input !== 0) continue;

    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) classes.push(nested);
    } else {
      classes.push(String(input));
    }
  }

  return classes.join(' ');
}
