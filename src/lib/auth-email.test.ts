import { describe, expect, it } from 'vitest';
import { USERNAME_EMAIL_DOMAIN, usernameToEmail } from './auth-email';

describe('usernameToEmail', () => {
  it('membentuk email sintetis dari username', () => {
    expect(usernameToEmail('drg.andi')).toBe(`drg.andi@${USERNAME_EMAIL_DOMAIN}`);
  });

  it('memangkas spasi di ujung (FSD §3.1 langkah 2)', () => {
    expect(usernameToEmail('  resepsionis ')).toBe(`resepsionis@${USERNAME_EMAIL_DOMAIN}`);
  });
});
