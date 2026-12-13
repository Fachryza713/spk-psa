// Kelas dasar dan ukuran tombol (§B10.1), dipakai bersama `Button` dan `ButtonLink`.
// File terpisah supaya file komponen hanya mengekspor komponen (react-refresh).
export type ButtonSize = 'md' | 'sm' | 'icon';

export const buttonBase =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm ' +
  'transition-colors duration-fast ease-standard outline-none focus-visible:shadow-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0';

export const buttonSizes: Record<ButtonSize, string> = {
  md: 'h-10 px-4 text-body-strong [&_svg]:size-[18px]',
  sm: 'h-9 px-3 text-label-strong [&_svg]:size-4',
  icon: 'size-9 [&_svg]:size-[18px]',
};
