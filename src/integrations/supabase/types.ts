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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          id?: never
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      airport_doc_pages: {
        Row: {
          body: string
          chart_id: string
          doc_id: string
          eff: string
          hash: string
          icao: string
          kind: string
          page: number
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          chart_id?: string
          doc_id: string
          eff?: string
          hash?: string
          icao: string
          kind?: string
          page: number
          title?: string
        }
        Update: {
          body?: string
          chart_id?: string
          doc_id?: string
          eff?: string
          hash?: string
          icao?: string
          kind?: string
          page?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "airport_doc_pages_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "airport_docs"
            referencedColumns: ["id"]
          },
        ]
      }
      airport_doc_rules: {
        Row: {
          chart_id: string
          cond: NonNullable<Json>
          created_at: string
          icao: string
          id: string
          page: number | null
          page_hash: string
          quote: string
          severity: string
          status: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          chart_id?: string
          cond?: NonNullable<Json>
          created_at?: string
          icao: string
          id?: string
          page?: number | null
          page_hash?: string
          quote?: string
          severity?: string
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          chart_id?: string
          cond?: NonNullable<Json>
          created_at?: string
          icao?: string
          id?: string
          page?: number | null
          page_hash?: string
          quote?: string
          severity?: string
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      airport_docs: {
        Row: {
          bytes: number
          icao: string
          id: string
          pages: number
          path: string
          sha256: string
          source: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          bytes?: number
          icao: string
          id?: string
          pages?: number
          path: string
          sha256?: string
          source?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          bytes?: number
          icao?: string
          id?: string
          pages?: number
          path?: string
          sha256?: string
          source?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      airport_profiles: {
        Row: {
          airport_name: string
          arff: string
          arff_cat: number | null
          capture_date: string
          country: string
          fir: string
          has_runways: boolean
          iata: string
          icao: string
          longest_runway_m: number | null
          overrides: NonNullable<Json>
          profile: NonNullable<Json>
          revision: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          airport_name?: string
          arff?: string
          arff_cat?: never
          capture_date: string
          country?: string
          fir?: string
          has_runways?: boolean
          iata?: string
          icao: string
          longest_runway_m?: number | null
          overrides?: NonNullable<Json>
          profile?: NonNullable<Json>
          revision?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          airport_name?: string
          arff?: string
          arff_cat?: never
          capture_date?: string
          country?: string
          fir?: string
          has_runways?: boolean
          iata?: string
          icao?: string
          longest_runway_m?: number | null
          overrides?: NonNullable<Json>
          profile?: NonNullable<Json>
          revision?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          room_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rooms: {
        Row: {
          created_at: string
          created_by: string | null
          dm_key: string | null
          id: string
          kind: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dm_key?: string | null
          id?: string
          kind?: string
          name?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dm_key?: string | null
          id?: string
          kind?: string
          name?: string
        }
        Relationships: []
      }
      fb_session: {
        Row: {
          cookies: string
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cookies?: string
          id?: number
          updated_at?: string
        }
        Update: {
          cookies?: string
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      handovers: {
        Row: {
          flights: NonNullable<Json>
          from_dsp: string
          id: string
          shift: string
          shift_date: string
          to_dsp: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          flights?: NonNullable<Json>
          from_dsp?: string
          id?: string
          shift: string
          shift_date: string
          to_dsp?: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          flights?: NonNullable<Json>
          from_dsp?: string
          id?: string
          shift?: string
          shift_date?: string
          to_dsp?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      khb_workspaces: {
        Row: {
          revision: number
          state: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          revision?: number
          state?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          revision?: number
          state?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      omni_session: {
        Row: {
          exp: string | null
          token: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          exp?: string | null
          token?: string
          updated_at?: string
          username: string
        }
        Update: {
          exp?: string | null
          token?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      pc_jobs: {
        Row: {
          created_at: string
          done_at: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          result: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_at?: string | null
          id?: string
          kind: string
          payload?: NonNullable<Json>
          result?: Json | null
          status?: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          result?: Json | null
          status?: string
        }
        Relationships: []
      }
      pc_jobs_new: {
        Row: {
          created_at: string
          done_at: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          result: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_at?: string | null
          id?: string
          kind: string
          payload?: NonNullable<Json>
          result?: Json | null
          status?: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          result?: Json | null
          status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          last_seen_at: string | null
          original_username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          last_seen_at?: string | null
          original_username?: string | null
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          last_seen_at?: string | null
          original_username?: string | null
        }
        Relationships: []
      }
      user_credentials: {
        Row: {
          aims_cookies: string
          data: NonNullable<Json>
          fb_cookies: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aims_cookies?: string
          data?: NonNullable<Json>
          fb_cookies?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aims_cookies?: string
          data?: NonNullable<Json>
          fb_cookies?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      airport_profile_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      save_airport_profiles: { Args: { _rows: Json }; Returns: Json }
      save_khb_workspace: {
        Args: { _expected_revision: number; _state: Json }
        Returns: Json
      }
      tool_file_owners: {
        Args: Record<PropertyKey, never>
        Returns: {
          name: string
          owner_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "dispatcher"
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
    Enums: {
      app_role: ["admin", "dispatcher"],
    },
  },
} as const
