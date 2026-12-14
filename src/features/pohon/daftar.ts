// Alternatif teks diagram pohon keputusan (aksesibilitas): aturan per node pemeriksaan dalam
// bentuk daftar bertingkat. Kalimat disusun dari basis pengetahuan. Fungsi murni.
import { NODE_IDS, NODES, RULES, TINDAKAN, type NodeDef, type Rule } from '@/knowledge/psa-tree';
import { JARAK_KONTROL, labelHasil } from './buildGraph';

export interface CabangDaftar {
  rule: Rule;
  /** Hasil pemeriksaan pemicu, misal "Kotor" atau "Salah satu positif". */
  hasil: string;
  /** Akibatnya, misal "T01 Rujuk ke bagian perio, lalu cek ulang P01". */
  akibat: string;
}

export interface NodeDaftar {
  node: NodeDef;
  cabang: CabangDaftar[];
}

/** Akibat satu aturan: tindakan, jadwal kontrol, status akhir, lalu node berikutnya. */
export function kalimatAkibat(rule: Rule): string {
  const bagian: string[] = [];
  if (rule.tindakan) bagian.push(`${rule.tindakan} ${TINDAKAN[rule.tindakan].nama}`);
  if (rule.effect?.jadwalKontrol) {
    bagian.push(`jadwal kontrol ${JARAK_KONTROL[rule.effect.jadwalKontrol]}`);
  }
  // Status akhir ditulis jika belum terbaca dari nama tindakannya (T06 sudah "PSA berhasil").
  const status = rule.effect?.status ? `PSA ${rule.effect.status}` : undefined;
  const namaTindakan = rule.tindakan ? TINDAKAN[rule.tindakan].nama.toLowerCase() : '';
  if (status && status.toLowerCase() !== namaTindakan) bagian.push(status);
  if (rule.next === 'SELESAI') bagian.push('perawatan selesai');
  else if (rule.effect?.siklusBaru) bagian.push(`siklus baru, mulai lagi dari ${rule.next}`);
  else if (rule.tindakan) bagian.push(`lalu cek ulang ${rule.next}`);
  else bagian.push(`lanjut ke ${rule.next}`);
  const kalimat = bagian.join(', ');
  return kalimat.charAt(0).toUpperCase() + kalimat.slice(1);
}

/** Node P01–P07 beserta cabang aturannya, urut node lalu ID aturan. */
export function susunDaftar(rules: readonly Rule[] = RULES): NodeDaftar[] {
  return NODE_IDS.map((id) => ({
    node: NODES[id],
    cabang: rules
      .filter((r) => r.node === id)
      .map((rule) => ({ rule, hasil: labelHasil(rule), akibat: kalimatAkibat(rule) })),
  }));
}
