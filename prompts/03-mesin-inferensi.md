# Prompt 03 — Basis pengetahuan dan mesin inferensi (forward chaining)

```
Fitur: basis pengetahuan PSA dan mesin inferensi forward chaining.
Prasyarat: prompt 00 selesai. Tidak bergantung pada UI atau Supabase.

## Baca dulu
- docs/SRS.md Lampiran A (A.1 pemeriksaan, A.2 tindakan, A.3 aturan R01–R14) dan §2.7 (asumsi)
- docs/FSD.md §8 (struktur, algoritma, contoh penelusuran, uji konsistensi), §9.4 (perawatanKe)
- docs/PRD.md §7
- AGENT.md §4 dan §5

## Kerjakan

1. src/knowledge/psa-tree.ts
   - NODES P01–P07 dengan nama, petunjuk, dan fields (key, label, options value/label/hint) persis
     seperti SRS A.1. P04 punya tiga field (perkusi, palpasi, mobilitas). P05 punya field jalur
     (sekali/multi) dan status (selesai/belum_selesai).
   - TINDAKAN T01–T06 dengan nama dan penjelasan.
   - RULES R01–R14 persis SRS A.3, termasuk effect (jadwalKontrol '7d'/'6m', siklusBaru, status).
   - Teks petunjuk dan penjelasan diberi komentar `// TODO: cek dengan TA Zulfahmi (2014)`.
   - Fungsi bantu describeRule(rule) yang menghasilkan kalimat "JIKA P03 = Positif MAKA T03"
     (pakai label opsi, bukan value). Untuk R07: "JIKA perkusi, palpasi, dan mobilitas Negatif".
     Untuk R08: "JIKA perkusi, palpasi, atau mobilitas Positif".
2. src/knowledge/perawatan-map.ts — fungsi perawatanKe(node, input) sesuai FSD §9.4.
3. src/knowledge/tree-layout.ts — kosongkan dulu dengan TODO (diisi di prompt 13).
4. src/engine/inference.ts — fungsi murni, tanpa React, tanpa Supabase:
   - validateInput(node, input): string[]
   - evaluate(node, input): EvalResult — tepat satu aturan; lempar InvalidInputError atau
     KnowledgeBaseError sesuai FSD §8.2.
   - startNode(): 'P01'
   - applyEffects(kasus, result, now): KasusPatch — menghitung patch kasus (current_node,
     jalur, jadwal_kontrol, siklus, status, selesai, kunjungan_terbuka) sesuai FSD §7.6 langkah 5,
     termasuk BR-08 (jalur sekali + belum selesai → multi). Fungsi ini juga murni; hasilnya
     yang nanti dikirim ke RPC simpan_langkah sebagai p_patch.
   - buildEntry(kasus, node, input, result, catatan): objek p_entry untuk RPC.
5. src/engine/inference.test.ts:
   - Satu test per aturan R01–R14 (input contoh → rule, tindakan, next, efek).
   - Enumerasi semua kombinasi input setiap node: tepat satu aturan cocok.
   - Semua rule.next valid, semua rule.tindakan ada di TINDAKAN.
   - Contoh penelusuran FSD §8.3 (P03 negatif → P04 palpasi positif → T03 → P03).
   - applyEffects: R09 menghasilkan jadwal +7 hari, R11 +6 bulan, R12 siklus +1 dan jalur null,
     R13 status berhasil + selesai, R14 status gagal, BR-08.
   - validateInput menolak field kosong dan nilai di luar opsi.

## Jangan
- Jangan menulis logika alur klinis di luar src/knowledge dan src/engine.
- Jangan import apa pun dari React atau Supabase di dua folder itu.

## Selesai jika
- [ ] npm run test lulus dengan cakupan R01–R14 lengkap.
- [ ] npm run typecheck lulus.

Di akhir, tampilkan tabel R01–R14 hasil describeRule() dan jumlah test yang lulus.
Pesan commit: "feat(engine): basis pengetahuan dan mesin forward chaining"
```
