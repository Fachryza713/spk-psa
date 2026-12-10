export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      kasus_psa: {
        Row: {
          current_node: string
          id: string
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah: number
          kunjungan_ke: number
          kunjungan_terbuka: boolean
          mulai: string
          pasien_id: string
          selesai: string | null
          siklus: number
          status: Database["public"]["Enums"]["status_kasus"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_node?: string
          id?: string
          jadwal_kontrol?: string | null
          jalur?: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah?: number
          kunjungan_ke?: number
          kunjungan_terbuka?: boolean
          mulai?: string
          pasien_id: string
          selesai?: string | null
          siklus?: number
          status?: Database["public"]["Enums"]["status_kasus"]
          updated_at?: string
        }
        Update: {
          current_node?: string
          id?: string
          jadwal_kontrol?: string | null
          jalur?: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah?: number
          kunjungan_ke?: number
          kunjungan_terbuka?: boolean
          mulai?: string
          pasien_id?: string
          selesai?: string | null
          siklus?: number
          status?: Database["public"]["Enums"]["status_kasus"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kasus_psa_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: true
            referencedRelation: "pasien"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kasus_psa_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: true
            referencedRelation: "v_pasien"
            referencedColumns: ["id"]
          },
        ]
      }
      log_pindah_dokter: {
        Row: {
          created_at: string
          dari_dokter_id: string
          id: string
          ke_dokter_id: string
          oleh_user_id: string
          pasien_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dari_dokter_id: string
          id?: string
          ke_dokter_id: string
          oleh_user_id: string
          pasien_id: string
        }
        Update: {
          created_at?: string
          dari_dokter_id?: string
          id?: string
          ke_dokter_id?: string
          oleh_user_id?: string
          pasien_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "log_pindah_dokter_dari_dokter_id_fkey"
            columns: ["dari_dokter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "log_pindah_dokter_ke_dokter_id_fkey"
            columns: ["ke_dokter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "log_pindah_dokter_oleh_user_id_fkey"
            columns: ["oleh_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "log_pindah_dokter_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: false
            referencedRelation: "pasien"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "log_pindah_dokter_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: false
            referencedRelation: "v_pasien"
            referencedColumns: ["id"]
          },
        ]
      }
      pasien: {
        Row: {
          alamat: string | null
          created_at: string
          created_by: string
          dokter_id: string
          gigi: string
          id: string
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"]
          keluhan: string | null
          nama: string
          no_rm: string
          telepon: string | null
          tgl_lahir: string
        }
        ComputedFields: never
        Insert: {
          alamat?: string | null
          created_at?: string
          created_by?: string
          dokter_id: string
          gigi: string
          id?: string
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"]
          keluhan?: string | null
          nama: string
          no_rm: string
          telepon?: string | null
          tgl_lahir: string
        }
        Update: {
          alamat?: string | null
          created_at?: string
          created_by?: string
          dokter_id?: string
          gigi?: string
          id?: string
          jenis_kelamin?: Database["public"]["Enums"]["jenis_kelamin"]
          keluhan?: string | null
          nama?: string
          no_rm?: string
          telepon?: string | null
          tgl_lahir?: string
        }
        Relationships: [
          {
            foreignKeyName: "pasien_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pasien_dokter_id_fkey"
            columns: ["dokter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          nama: string
          role: Database["public"]["Enums"]["role_user"]
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id: string
          nama: string
          role: Database["public"]["Enums"]["role_user"]
          username: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          nama?: string
          role?: Database["public"]["Enums"]["role_user"]
          username?: string
        }
        Relationships: []
      }
      riwayat_entry: {
        Row: {
          catatan: string | null
          created_at: string
          dokter_id: string
          id: string
          input: NonNullable<Json>
          kasus_id: string
          kunjungan_ke: number
          next_node: string
          node_id: Database["public"]["Enums"]["node_id"]
          pasien_id: string
          perawatan_ke: number
          rule_id: string
          siklus: number
          tindakan_dikonfirmasi: boolean | null
          tindakan_id: Database["public"]["Enums"]["tindakan_id"] | null
        }
        ComputedFields: never
        Insert: {
          catatan?: string | null
          created_at?: string
          dokter_id: string
          id?: string
          input: NonNullable<Json>
          kasus_id: string
          kunjungan_ke: number
          next_node: string
          node_id: Database["public"]["Enums"]["node_id"]
          pasien_id: string
          perawatan_ke: number
          rule_id: string
          siklus: number
          tindakan_dikonfirmasi?: boolean | null
          tindakan_id?: Database["public"]["Enums"]["tindakan_id"] | null
        }
        Update: {
          catatan?: string | null
          created_at?: string
          dokter_id?: string
          id?: string
          input?: NonNullable<Json>
          kasus_id?: string
          kunjungan_ke?: number
          next_node?: string
          node_id?: Database["public"]["Enums"]["node_id"]
          pasien_id?: string
          perawatan_ke?: number
          rule_id?: string
          siklus?: number
          tindakan_dikonfirmasi?: boolean | null
          tindakan_id?: Database["public"]["Enums"]["tindakan_id"] | null
        }
        Relationships: [
          {
            foreignKeyName: "riwayat_entry_dokter_id_fkey"
            columns: ["dokter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_entry_kasus_id_fkey"
            columns: ["kasus_id"]
            isOneToOne: false
            referencedRelation: "kasus_psa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_entry_kasus_id_fkey"
            columns: ["kasus_id"]
            isOneToOne: false
            referencedRelation: "v_pasien"
            referencedColumns: ["kasus_id"]
          },
          {
            foreignKeyName: "riwayat_entry_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: false
            referencedRelation: "pasien"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_entry_pasien_id_fkey"
            columns: ["pasien_id"]
            isOneToOne: false
            referencedRelation: "v_pasien"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_pasien: {
        Row: {
          alamat: string | null
          created_at: string | null
          created_by: string | null
          current_node: string | null
          dokter_id: string | null
          dokter_nama: string | null
          gigi: string | null
          id: string | null
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"] | null
          jumlah_langkah: number | null
          kasus_id: string | null
          kasus_mulai: string | null
          kasus_selesai: string | null
          kasus_status: Database["public"]["Enums"]["status_kasus"] | null
          kasus_updated_at: string | null
          keluhan: string | null
          kunjungan_ke: number | null
          kunjungan_terbuka: boolean | null
          langkah_terakhir_at: string | null
          langkah_terakhir_node_id:
            | Database["public"]["Enums"]["node_id"]
            | null
          langkah_terakhir_tindakan_id:
            | Database["public"]["Enums"]["tindakan_id"]
            | null
          nama: string | null
          no_rm: string | null
          siklus: number | null
          status: string | null
          telepon: string | null
          tgl_lahir: string | null
          umur: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "pasien_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pasien_dokter_id_fkey"
            columns: ["dokter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      akhiri_kunjungan: {
        Args: { p_jadwal_kontrol?: string; p_kasus_id: string }
        Returns: {
          current_node: string
          id: string
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah: number
          kunjungan_ke: number
          kunjungan_terbuka: boolean
          mulai: string
          pasien_id: string
          selesai: string | null
          siklus: number
          status: Database["public"]["Enums"]["status_kasus"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "kasus_psa"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auth_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["role_user"]
      }
      buka_kunjungan: {
        Args: { p_kasus_id: string }
        Returns: {
          current_node: string
          id: string
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah: number
          kunjungan_ke: number
          kunjungan_terbuka: boolean
          mulai: string
          pasien_id: string
          selesai: string | null
          siklus: number
          status: Database["public"]["Enums"]["status_kasus"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "kasus_psa"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      konfirmasi_tindakan: { Args: { p_entry_id: string }; Returns: undefined }
      mulai_perawatan: {
        Args: { p_pasien_id: string }
        Returns: {
          current_node: string
          id: string
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah: number
          kunjungan_ke: number
          kunjungan_terbuka: boolean
          mulai: string
          pasien_id: string
          selesai: string | null
          siklus: number
          status: Database["public"]["Enums"]["status_kasus"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "kasus_psa"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mulai_siklus_baru: {
        Args: { p_kasus_id: string }
        Returns: {
          current_node: string
          id: string
          jadwal_kontrol: string | null
          jalur: Database["public"]["Enums"]["jalur_psa"] | null
          jumlah_langkah: number
          kunjungan_ke: number
          kunjungan_terbuka: boolean
          mulai: string
          pasien_id: string
          selesai: string | null
          siklus: number
          status: Database["public"]["Enums"]["status_kasus"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "kasus_psa"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pindah_dokter: {
        Args: { p_dokter_baru: string; p_pasien_id: string }
        Returns: undefined
      }
      simpan_langkah: {
        Args: { p_entry: Json; p_kasus_id: string; p_patch?: Json }
        Returns: {
          catatan: string | null
          created_at: string
          dokter_id: string
          id: string
          input: NonNullable<Json>
          kasus_id: string
          kunjungan_ke: number
          next_node: string
          node_id: Database["public"]["Enums"]["node_id"]
          pasien_id: string
          perawatan_ke: number
          rule_id: string
          siklus: number
          tindakan_dikonfirmasi: boolean | null
          tindakan_id: Database["public"]["Enums"]["tindakan_id"] | null
        }
        SetofOptions: {
          from: "*"
          to: "riwayat_entry"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      jalur_psa: "sekali" | "multi"
      jenis_kelamin: "L" | "P"
      node_id: "P01" | "P02" | "P03" | "P04" | "P05" | "P06" | "P07"
      role_user: "admin" | "resepsionis" | "dokter"
      status_kasus: "aktif" | "berhasil" | "gagal"
      tindakan_id: "T01" | "T02" | "T03" | "T04" | "T05" | "T06"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      jalur_psa: ["sekali", "multi"],
      jenis_kelamin: ["L", "P"],
      node_id: ["P01", "P02", "P03", "P04", "P05", "P06", "P07"],
      role_user: ["admin", "resepsionis", "dokter"],
      status_kasus: ["aktif", "berhasil", "gagal"],
      tindakan_id: ["T01", "T02", "T03", "T04", "T05", "T06"],
    },
  },
} as const
