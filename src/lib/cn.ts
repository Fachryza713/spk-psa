// Menggabungkan kelas CSS dan membuang nilai kosong. Sengaja tanpa tailwind-merge:
// komponen tidak menimpa kelas yang bertabrakan, jadi penggabungan sederhana cukup.
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
