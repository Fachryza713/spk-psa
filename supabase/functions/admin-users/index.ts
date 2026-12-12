// Edge Function admin-users: tambah user (POST) dan hapus user (DELETE), hanya untuk admin.
// Logika dan pengujiannya ada di ../_shared/admin-users.ts. Deploy: lihat README.
import { layaniAdminUsers } from '../_shared/admin-users.ts';
import { buatClientAdmin, originAplikasi } from '../_shared/env.ts';

const admin = buatClientAdmin();
const origins = originAplikasi();

Deno.serve((req) => layaniAdminUsers(req, admin, origins));
