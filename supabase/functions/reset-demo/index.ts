// Edge Function reset-demo: kembalikan data demo awal (FSD §4.4), hanya untuk admin.
// Logika ada di ../_shared/reset-demo.ts. Deploy: lihat README.
import { buatClientAdmin, originAplikasi } from '../_shared/env.ts';
import { layaniResetDemo } from '../_shared/reset-demo.ts';
import type { SeedData } from '../_shared/seed.ts';
import seedData from '../_shared/seed-data.json' with { type: 'json' };

const admin = buatClientAdmin();
const origins = originAplikasi();

Deno.serve((req) => layaniResetDemo(req, admin, origins, seedData as SeedData));
