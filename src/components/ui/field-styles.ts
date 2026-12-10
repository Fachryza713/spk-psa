/**
 * Gaya bersama Input, Textarea, Select (Figma Input 3:128):
 * default border border-strong; fokus border 2 px primary (dibuat dengan inset shadow 1 px
 * supaya tinggi tidak berubah); error border danger; nonaktif bg surface-muted, teks ink-subtle.
 */
export const fieldBase =
  'w-full rounded-sm border bg-surface text-body text-ink placeholder:text-ink-subtle ' +
  'outline-none transition-colors duration-fast ease-standard ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle';

export function fieldState(invalid: boolean) {
  return invalid
    ? 'border-danger focus:shadow-inset-danger'
    : 'border-border-strong focus:border-primary focus:shadow-inset-primary';
}
