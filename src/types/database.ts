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
      app_settings: {
        Row: {
          confirmation_threshold: number
          confirmations_per_day: number
          id: boolean
          reopen_window_days: number
          reports_per_day: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmation_threshold?: number
          confirmations_per_day?: number
          id?: boolean
          reopen_window_days?: number
          reports_per_day?: number
          updated_at?: string
        }
        Update: {
          confirmation_threshold?: number
          confirmations_per_day?: number
          id?: boolean
          reopen_window_days?: number
          reports_per_day?: number
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          id: number
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: never
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          id?: never
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_suspended: boolean
          suburb: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
          is_suspended?: boolean
          suburb?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_suspended?: boolean
          suburb?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      report_confirmations: {
        Row: {
          created_at: string
          report_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          report_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          report_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_confirmations_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_confirmations_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_flags: {
        Row: {
          created_at: string
          flagged_by: string | null
          id: string
          reason: string
          report_id: string
          resolved_at: string | null
          resolved_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flagged_by?: string | null
          id?: string
          reason: string
          report_id: string
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Update: {
          created_at?: string
          flagged_by?: string | null
          id?: string
          reason?: string
          report_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_flags_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_flags_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_images: {
        Row: {
          created_at: string
          height: number | null
          id: string
          position: number
          report_id: string
          review_state: Database["public"]["Enums"]["image_review_state"]
          storage_path: string
          thumbnail_path: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height?: number | null
          id?: string
          position?: number
          report_id: string
          review_state?: Database["public"]["Enums"]["image_review_state"]
          storage_path: string
          thumbnail_path?: string | null
          width?: number | null
        }
        Update: {
          created_at?: string
          height?: number | null
          id?: string
          position?: number
          report_id?: string
          review_state?: Database["public"]["Enums"]["image_review_state"]
          storage_path?: string
          thumbnail_path?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "report_images_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_images_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_updates: {
        Row: {
          actor_id: string | null
          actor_kind: Database["public"]["Enums"]["actor_kind"]
          created_at: string
          id: string
          new_status: Database["public"]["Enums"]["report_status"]
          note: string | null
          previous_status: Database["public"]["Enums"]["report_status"] | null
          report_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_kind: Database["public"]["Enums"]["actor_kind"]
          created_at?: string
          id?: string
          new_status: Database["public"]["Enums"]["report_status"]
          note?: string | null
          previous_status?: Database["public"]["Enums"]["report_status"] | null
          report_id: string
        }
        Update: {
          actor_id?: string | null
          actor_kind?: Database["public"]["Enums"]["actor_kind"]
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["report_status"]
          note?: string | null
          previous_status?: Database["public"]["Enums"]["report_status"] | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_updates_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_updates_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          category_id: number
          confirmation_count: number
          created_at: string
          description: string
          hidden_reason: string | null
          id: string
          is_hidden: boolean
          location: unknown
          number: number
          reporter_id: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["report_status"]
          suburb: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: number
          confirmation_count?: number
          created_at?: string
          description: string
          hidden_reason?: string | null
          id?: string
          is_hidden?: boolean
          location: unknown
          number?: never
          reporter_id?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          suburb?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: number
          confirmation_count?: number
          created_at?: string
          description?: string
          hidden_reason?: string | null
          id?: string
          is_hidden?: boolean
          location?: unknown
          number?: never
          reporter_id?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          suburb?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_report_images: {
        Row: {
          height: number | null
          id: string | null
          position: number | null
          report_id: string | null
          storage_path: string | null
          thumbnail_path: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          height?: number | null
          id?: string | null
          position?: number | null
          report_id?: string | null
          storage_path?: string | null
          thumbnail_path?: string | null
          width?: number | null
        }
        Update: {
          height?: number | null
          id?: string | null
          position?: number | null
          report_id?: string | null
          storage_path?: string | null
          thumbnail_path?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "report_images_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_images_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      public_report_updates: {
        Row: {
          actor_kind: Database["public"]["Enums"]["actor_kind"] | null
          created_at: string | null
          id: string | null
          new_status: Database["public"]["Enums"]["report_status"] | null
          note: string | null
          previous_status: Database["public"]["Enums"]["report_status"] | null
          report_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_kind?: Database["public"]["Enums"]["actor_kind"] | null
          created_at?: string | null
          id?: string | null
          new_status?: Database["public"]["Enums"]["report_status"] | null
          note?: string | null
          previous_status?: Database["public"]["Enums"]["report_status"] | null
          report_id?: string | null
        }
        Update: {
          actor_kind?: Database["public"]["Enums"]["actor_kind"] | null
          created_at?: string | null
          id?: string | null
          new_status?: Database["public"]["Enums"]["report_status"] | null
          note?: string | null
          previous_status?: Database["public"]["Enums"]["report_status"] | null
          report_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_updates_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "public_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_updates_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      public_reports: {
        Row: {
          category_name: string | null
          category_slug: string | null
          code: string | null
          confirmation_count: number | null
          created_at: string | null
          description: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
          photo_count: number | null
          status: Database["public"]["Enums"]["report_status"] | null
          suburb: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      change_report_status: {
        Args: {
          p_new_status: Database["public"]["Enums"]["report_status"]
          p_note?: string
          p_report_id: string
        }
        Returns: undefined
      }
      create_report: {
        Args: {
          p_category_slug: string
          p_description: string
          p_lat: number
          p_lng: number
          p_suburb?: string
          p_title: string
        }
        Returns: string
      }
      resolve_flag: { Args: { p_flag_id: string }; Returns: undefined }
      review_photo: {
        Args: {
          p_image_id: string
          p_state: Database["public"]["Enums"]["image_review_state"]
        }
        Returns: undefined
      }
      set_report_hidden: {
        Args: { p_hidden: boolean; p_reason?: string; p_report_id: string }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          p_role?: Database["public"]["Enums"]["staff_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      set_user_suspended: {
        Args: { p_suspended: boolean; p_user_id: string }
        Returns: undefined
      }
      staff_analytics: { Args: Record<PropertyKey, never>; Returns: Json }
      staff_overview: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      actor_kind: "resident" | "moderator" | "admin" | "system"
      image_review_state: "pending" | "approved" | "rejected"
      report_status:
        | "submitted"
        | "under_review"
        | "community_confirmed"
        | "acknowledged"
        | "in_progress"
        | "resolved"
        | "rejected"
        | "reopened"
      staff_role: "moderator" | "admin"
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
      actor_kind: ["resident", "moderator", "admin", "system"],
      image_review_state: ["pending", "approved", "rejected"],
      report_status: [
        "submitted",
        "under_review",
        "community_confirmed",
        "acknowledged",
        "in_progress",
        "resolved",
        "rejected",
        "reopened",
      ],
      staff_role: ["moderator", "admin"],
    },
  },
} as const
