// Username → email sintetis Supabase Auth. Sumbernya di supabase/functions/_shared supaya
// Edge Function admin-users memakai domain yang sama dengan login dan seed.
export { USERNAME_EMAIL_DOMAIN, usernameToEmail } from '@shared/auth-email';
