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
  public: {
    Tables: {
      tp_audit: {
        Row: {
          actor_id: string | null
          event_name: string
          id: string
          org_id: string
          recorded_at: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          event_name: string
          id?: string
          org_id: string
          recorded_at?: string
          subject_id: string
        }
        Update: {
          actor_id?: string | null
          event_name?: string
          id?: string
          org_id?: string
          recorded_at?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_audit_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_buyer_inquiries: {
        Row: {
          accepted_request_id: string | null
          buyer_color_min: number
          buyer_org_id: string
          buyer_staining_min: number
          created_at: string
          created_by: string
          deadline: string
          id: string
          lot: string
          po: string
          product_name: string
          sku: string
          sme_org_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_request_id?: string | null
          buyer_color_min: number
          buyer_org_id: string
          buyer_staining_min: number
          created_at?: string
          created_by: string
          deadline: string
          id?: string
          lot: string
          po: string
          product_name: string
          sku: string
          sme_org_id: string
        }
        Update: {
          accepted_request_id?: string | null
          buyer_color_min?: number
          buyer_org_id?: string
          buyer_staining_min?: number
          created_at?: string
          created_by?: string
          deadline?: string
          id?: string
          lot?: string
          po?: string
          product_name?: string
          sku?: string
          sme_org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_buyer_inquiries_accepted_request_id_fkey"
            columns: ["accepted_request_id"]
            isOneToOne: true
            referencedRelation: "tp_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_buyer_inquiries_buyer_org_id_fkey"
            columns: ["buyer_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_buyer_inquiries_sme_org_id_fkey"
            columns: ["sme_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_documents: {
        Row: {
          allow_sme_review: boolean
          color_grade: number
          created_at: string
          filename: string
          id: string
          lab: string
          lot: string
          method: string
          report_date: string
          report_id: string
          request_id: string
          sample_code: string
          staining_grade: number
          standard: string
          storage_path: string
          supplier_org_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          allow_sme_review?: boolean
          color_grade: number
          created_at?: string
          filename: string
          id?: string
          lab: string
          lot: string
          method: string
          report_date: string
          report_id: string
          request_id: string
          sample_code: string
          staining_grade: number
          standard?: string
          storage_path: string
          supplier_org_id: string
          uploaded_by: string
        }
        Update: {
          allow_sme_review?: boolean
          color_grade?: number
          created_at?: string
          filename?: string
          id?: string
          lab?: string
          lot?: string
          method?: string
          report_date?: string
          report_id?: string
          request_id?: string
          sample_code?: string
          staining_grade?: number
          standard?: string
          storage_path?: string
          supplier_org_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_documents_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "tp_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_documents_supplier_org_id_fkey"
            columns: ["supplier_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_dpp_publications: {
        Row: {
          id: string
          owner_org_id: string
          published_at: string
          published_by: string
          request_id: string
          revoked_at: string | null
          share_token: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          owner_org_id: string
          published_at?: string
          published_by: string
          request_id: string
          revoked_at?: string | null
          share_token?: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          id?: string
          owner_org_id?: string
          published_at?: string
          published_by?: string
          request_id?: string
          revoked_at?: string | null
          share_token?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "tp_dpp_publications_owner_org_id_fkey"
            columns: ["owner_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_dpp_publications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "tp_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          expires_at: string
          invite_email: string
          invited_by: string
          org_id: string
          role: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          expires_at?: string
          invite_email: string
          invited_by: string
          org_id: string
          role: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          expires_at?: string
          invite_email?: string
          invited_by?: string
          org_id?: string
          role?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_members: {
        Row: {
          created_at: string
          org_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          org_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_orgs: {
        Row: {
          created_at: string
          discoverable: boolean
          id: string
          kind: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discoverable?: boolean
          id?: string
          kind: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          discoverable?: boolean
          id?: string
          kind?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      tp_qa_reviews: {
        Row: {
          document_id: string
          id: string
          owner_org_id: string
          request_id: string
          result: string
          reviewed_at: string
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          document_id: string
          id?: string
          owner_org_id: string
          request_id: string
          result: string
          reviewed_at?: string
          reviewer_id: string
        }
        Update: {
          document_id?: string
          id?: string
          owner_org_id?: string
          request_id?: string
          result?: string
          reviewed_at?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_qa_reviews_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: true
            referencedRelation: "tp_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_qa_reviews_owner_org_id_fkey"
            columns: ["owner_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_qa_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "tp_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      tp_requests: {
        Row: {
          buyer_color_min: number
          buyer_org_id: string | null
          buyer_staining_min: number
          created_at: string
          created_by: string
          deadline: string
          deadline_source: string
          id: string
          lot: string
          owner_org_id: string
          po: string
          product_name: string
          sku: string
          supplier_org_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_color_min: number
          buyer_org_id?: string | null
          buyer_staining_min: number
          created_at?: string
          created_by: string
          deadline: string
          deadline_source?: string
          id?: string
          lot: string
          owner_org_id: string
          po: string
          product_name: string
          sku: string
          supplier_org_id: string
        }
        Update: {
          buyer_color_min?: number
          buyer_org_id?: string | null
          buyer_staining_min?: number
          created_at?: string
          created_by?: string
          deadline?: string
          deadline_source?: string
          id?: string
          lot?: string
          owner_org_id?: string
          po?: string
          product_name?: string
          sku?: string
          supplier_org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tp_requests_buyer_org_id_fkey"
            columns: ["buyer_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_requests_owner_org_id_fkey"
            columns: ["owner_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tp_requests_supplier_org_id_fkey"
            columns: ["supplier_org_id"]
            isOneToOne: false
            referencedRelation: "tp_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      tp_accept_buyer_inquiry: {
        Args: { _inquiry: string; _supplier_org: string }
        Returns: string
      }
      tp_accept_invite: { Args: { _token: string }; Returns: string }
      tp_cloud_ping: { Args: Record<PropertyKey, never>; Returns: string }
      tp_make_invite: {
        Args: { _email: string; _org: string; _role: string }
        Returns: string
      }
      tp_publish_dpp: { Args: { _request: string }; Returns: string }
      tp_read_public_dpp: { Args: { _token: string }; Returns: Json }
      tp_review_iso: {
        Args: { _checked_original_pdf: boolean; _document: string }
        Returns: string
      }
      tp_revoke_dpp: { Args: { _token: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
