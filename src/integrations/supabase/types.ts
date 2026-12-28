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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      access_requests: {
        Row: {
          breeds: string | null
          cattery_name: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          breeds?: string | null
          cattery_name?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          breeds?: string | null
          cattery_name?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_quota: {
        Row: {
          monthly_limit: number
          requested_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          monthly_limit?: number
          requested_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          monthly_limit?: number
          requested_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          id: string
          kind: string
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          used_at?: string
          user_id: string
        }
        Update: {
          id?: string
          kind?: string
          used_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cat_behaviour_entries: {
        Row: {
          cat_id: string
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          kind: string
          notes: string | null
          observed_time: string | null
          signs: string[]
          start_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          kind?: string
          notes?: string | null
          observed_time?: string | null
          signs?: string[]
          start_date: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          cat_id?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          kind?: string
          notes?: string | null
          observed_time?: string | null
          signs?: string[]
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cat_behaviour_entries_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      cat_health_records: {
        Row: {
          cat_id: string
          chip_number: string | null
          created_at: string
          files: string[]
          hd_left: string | null
          hd_right: string | null
          id: string
          kind: string
          notes: string | null
          passport_number: string | null
          record_date: string | null
          remind_date: string | null
          result: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          chip_number?: string | null
          created_at?: string
          files?: string[]
          hd_left?: string | null
          hd_right?: string | null
          id?: string
          kind: string
          notes?: string | null
          passport_number?: string | null
          record_date?: string | null
          remind_date?: string | null
          result?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          cat_id?: string
          chip_number?: string | null
          created_at?: string
          files?: string[]
          hd_left?: string | null
          hd_right?: string | null
          id?: string
          kind?: string
          notes?: string | null
          passport_number?: string | null
          record_date?: string | null
          remind_date?: string | null
          result?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cat_health_records_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      cat_weight_entries: {
        Row: {
          cat_id: string
          created_at: string
          created_by: string | null
          entry_date: string
          id: string
          notes: string | null
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          created_at?: string
          created_by?: string | null
          entry_date: string
          id?: string
          notes?: string | null
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          cat_id?: string
          created_at?: string
          created_by?: string | null
          entry_date?: string
          id?: string
          notes?: string | null
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cat_weight_entries_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      cats: {
        Row: {
          breed: string
          breeder: string | null
          color: string | null
          created_at: string
          date_of_birth: string | null
          ems_code: string | null
          gender: string
          health_notes: string | null
          health_tests: NonNullable<Json>
          id: string
          images: string[] | null
          loan_party: string | null
          loan_status: string
          name: string
          notes: string | null
          owner: string | null
          pedigree_url: string | null
          registration_number: string | null
          retired: boolean
          source_kitten_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          breed: string
          breeder?: string | null
          color?: string | null
          created_at?: string
          date_of_birth?: string | null
          ems_code?: string | null
          gender: string
          health_notes?: string | null
          health_tests?: NonNullable<Json>
          id?: string
          images?: string[] | null
          loan_party?: string | null
          loan_status?: string
          name: string
          notes?: string | null
          owner?: string | null
          pedigree_url?: string | null
          registration_number?: string | null
          retired?: boolean
          source_kitten_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          breed?: string
          breeder?: string | null
          color?: string | null
          created_at?: string
          date_of_birth?: string | null
          ems_code?: string | null
          gender?: string
          health_notes?: string | null
          health_tests?: NonNullable<Json>
          id?: string
          images?: string[] | null
          loan_party?: string | null
          loan_status?: string
          name?: string
          notes?: string | null
          owner?: string | null
          pedigree_url?: string | null
          registration_number?: string | null
          retired?: boolean
          source_kitten_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cost_entries: {
        Row: {
          account: string | null
          amount: number
          cat_id: string | null
          category: string
          created_at: string
          date_label: string | null
          description: string | null
          direction: string
          entry_date: string | null
          id: string
          insurance_policy_id: string | null
          is_unpaid: boolean
          kitten_id: string | null
          litter_id: string | null
          receipt_images: string[]
          related_to: string | null
          source: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account?: string | null
          amount: number
          cat_id?: string | null
          category?: string
          created_at?: string
          date_label?: string | null
          description?: string | null
          direction?: string
          entry_date?: string | null
          id?: string
          insurance_policy_id?: string | null
          is_unpaid?: boolean
          kitten_id?: string | null
          litter_id?: string | null
          receipt_images?: string[]
          related_to?: string | null
          source?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account?: string | null
          amount?: number
          cat_id?: string | null
          category?: string
          created_at?: string
          date_label?: string | null
          description?: string | null
          direction?: string
          entry_date?: string | null
          id?: string
          insurance_policy_id?: string | null
          is_unpaid?: boolean
          kitten_id?: string | null
          litter_id?: string | null
          receipt_images?: string[]
          related_to?: string | null
          source?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cost_entries_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_entries_insurance_policy_id_fkey"
            columns: ["insurance_policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_entries_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: false
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_entries_litter_id_fkey"
            columns: ["litter_id"]
            isOneToOne: false
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
        ]
      }
      foster_accounts: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      foster_activity: {
        Row: {
          action: string
          actor_id: string
          cat_id: string | null
          created_at: string
          id: string
          kitten_id: string | null
          litter_id: string | null
          litter_name: string | null
          owner_id: string
          target_id: string
          title: string | null
          what: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          cat_id?: string | null
          created_at?: string
          id?: string
          kitten_id?: string | null
          litter_id?: string | null
          litter_name?: string | null
          owner_id: string
          target_id: string
          title?: string | null
          what: string
        }
        Update: {
          action?: string
          actor_id?: string
          cat_id?: string | null
          created_at?: string
          id?: string
          kitten_id?: string | null
          litter_id?: string | null
          litter_name?: string | null
          owner_id?: string
          target_id?: string
          title?: string | null
          what?: string
        }
        Relationships: []
      }
      foster_shares: {
        Row: {
          cat_id: string
          created_at: string
          foster_email: string
          foster_name: string
          foster_user_id: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          created_at?: string
          foster_email: string
          foster_name: string
          foster_user_id: string
          id?: string
          owner_id: string
        }
        Update: {
          cat_id?: string
          created_at?: string
          foster_email?: string
          foster_name?: string
          foster_user_id?: string
          id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "foster_shares_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      ideas: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          priority: string | null
          status: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      import_staging: {
        Row: {
          id: number
          stmt: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          stmt: string
        }
        Update: {
          id?: number
          stmt?: string
        }
        Relationships: []
      }
      insurance_policies: {
        Row: {
          breeding_change_date: string | null
          breeding_change_note: string | null
          breeding_cover: string | null
          cat_id: string | null
          company: string
          created_at: string
          deductible: string | null
          end_date: string | null
          files: string[]
          hidden_defects_cover: string | null
          id: string
          insurance_type: string | null
          kitten_id: string | null
          life_cover: string | null
          limitations: string | null
          litter_id: string | null
          notes: string | null
          policyholder: string | null
          premium: number | null
          premium_period: string
          renewal_date: string | null
          reservations: string | null
          scope: string
          start_date: string | null
          updated_at: string
          user_id: string
          vet_cover: string | null
          waiting_days: number | null
        }
        ComputedFields: never
        Insert: {
          breeding_change_date?: string | null
          breeding_change_note?: string | null
          breeding_cover?: string | null
          cat_id?: string | null
          company: string
          created_at?: string
          deductible?: string | null
          end_date?: string | null
          files?: string[]
          hidden_defects_cover?: string | null
          id?: string
          insurance_type?: string | null
          kitten_id?: string | null
          life_cover?: string | null
          limitations?: string | null
          litter_id?: string | null
          notes?: string | null
          policyholder?: string | null
          premium?: number | null
          premium_period?: string
          renewal_date?: string | null
          reservations?: string | null
          scope: string
          start_date?: string | null
          updated_at?: string
          user_id?: string
          vet_cover?: string | null
          waiting_days?: number | null
        }
        Update: {
          breeding_change_date?: string | null
          breeding_change_note?: string | null
          breeding_cover?: string | null
          cat_id?: string | null
          company?: string
          created_at?: string
          deductible?: string | null
          end_date?: string | null
          files?: string[]
          hidden_defects_cover?: string | null
          id?: string
          insurance_type?: string | null
          kitten_id?: string | null
          life_cover?: string | null
          limitations?: string | null
          litter_id?: string | null
          notes?: string | null
          policyholder?: string | null
          premium?: number | null
          premium_period?: string
          renewal_date?: string | null
          reservations?: string | null
          scope?: string
          start_date?: string | null
          updated_at?: string
          user_id?: string
          vet_cover?: string | null
          waiting_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "insurance_policies_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_policies_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: false
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insurance_policies_litter_id_fkey"
            columns: ["litter_id"]
            isOneToOne: false
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
        ]
      }
      insurance_terms: {
        Row: {
          created_at: string
          files: string[]
          id: string
          label: string
          notes: string | null
          policy_id: string
          user_id: string
          valid_from: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          files?: string[]
          id?: string
          label: string
          notes?: string | null
          policy_id: string
          user_id?: string
          valid_from: string
        }
        Update: {
          created_at?: string
          files?: string[]
          id?: string
          label?: string
          notes?: string | null
          policy_id?: string
          user_id?: string
          valid_from?: string
        }
        Relationships: [
          {
            foreignKeyName: "insurance_terms_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      judges: {
        Row: {
          country: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          organization: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          organization?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          organization?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      judging_results: {
        Row: {
          cat_id: string
          created_at: string
          date: string
          id: string
          images: string[] | null
          judge_id: string | null
          my_rating: number | null
          notes: string | null
          ocr_text: string | null
          result: string | null
          show_id: string | null
          structured_result: Json | null
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          created_at?: string
          date: string
          id?: string
          images?: string[] | null
          judge_id?: string | null
          my_rating?: number | null
          notes?: string | null
          ocr_text?: string | null
          result?: string | null
          show_id?: string | null
          structured_result?: Json | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          cat_id?: string
          created_at?: string
          date?: string
          id?: string
          images?: string[] | null
          judge_id?: string | null
          my_rating?: number | null
          notes?: string | null
          ocr_text?: string | null
          result?: string | null
          show_id?: string | null
          structured_result?: Json | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "judging_results_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "judging_results_judge_id_fkey"
            columns: ["judge_id"]
            isOneToOne: false
            referencedRelation: "judges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "judging_results_show_id_fkey"
            columns: ["show_id"]
            isOneToOne: false
            referencedRelation: "shows"
            referencedColumns: ["id"]
          },
        ]
      }
      kitten_notes: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          id: string
          kitten_id: string
          note: string
          note_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kitten_id: string
          note: string
          note_date?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kitten_id?: string
          note?: string
          note_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kitten_notes_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: false
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
        ]
      }
      kitten_private: {
        Row: {
          kitten_id: string
          reserved_by: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          kitten_id: string
          reserved_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          kitten_id?: string
          reserved_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kitten_private_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: true
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
        ]
      }
      kittens: {
        Row: {
          birth_weight: number | null
          color: string | null
          color_code: string | null
          complication_notes: string | null
          complication_type: string | null
          created_at: string
          ems_code: string | null
          gender: string | null
          id: string
          images: string[] | null
          in_breeding: boolean
          litter_id: string
          name: string | null
          notes: string | null
          reserved_by: string | null
          retained_cat_id: string | null
          retention_choice: Json | null
          status: string | null
          updated_at: string
          updated_by: string | null
          user_id: string
          weight_log: Json | null
          weight_rules: Json | null
        }
        ComputedFields: never
        Insert: {
          birth_weight?: number | null
          color?: string | null
          color_code?: string | null
          complication_notes?: string | null
          complication_type?: string | null
          created_at?: string
          ems_code?: string | null
          gender?: string | null
          id?: string
          images?: string[] | null
          in_breeding?: boolean
          litter_id: string
          name?: string | null
          notes?: string | null
          reserved_by?: string | null
          retained_cat_id?: string | null
          retention_choice?: Json | null
          status?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
          weight_log?: Json | null
          weight_rules?: Json | null
        }
        Update: {
          birth_weight?: number | null
          color?: string | null
          color_code?: string | null
          complication_notes?: string | null
          complication_type?: string | null
          created_at?: string
          ems_code?: string | null
          gender?: string | null
          id?: string
          images?: string[] | null
          in_breeding?: boolean
          litter_id?: string
          name?: string | null
          notes?: string | null
          reserved_by?: string | null
          retained_cat_id?: string | null
          retention_choice?: Json | null
          status?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          weight_log?: Json | null
          weight_rules?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kittens_litter_id_fkey"
            columns: ["litter_id"]
            isOneToOne: false
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kittens_retained_cat_id_fkey"
            columns: ["retained_cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      litter_private: {
        Row: {
          buyers_info: string | null
          litter_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          buyers_info?: string | null
          litter_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          buyers_info?: string | null
          litter_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "litter_private_litter_id_fkey"
            columns: ["litter_id"]
            isOneToOne: true
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
        ]
      }
      litters: {
        Row: {
          alternative_combinations: string | null
          birth_date: string | null
          birth_log: NonNullable<Json>
          birth_notes: string | null
          blood_type_notes: string | null
          buyers_info: string | null
          completion_date: string | null
          created_at: string
          deadline_dates: NonNullable<Json>
          evaluation: string | null
          expected_date: string | null
          external_father_name: string | null
          external_father_pedigree_url: string | null
          father_id: string | null
          handover_checklist: NonNullable<Json>
          id: string
          images: string[] | null
          inbreeding_coefficient: number | null
          kitten_count: number | null
          mating_date: string | null
          mating_date_from: string | null
          mating_date_to: string | null
          mating_notes: string | null
          mother_id: string | null
          mother_weight_log: Json | null
          name: string
          notes: string | null
          nrr_registered: boolean | null
          pregnancy_notes: string | null
          pregnancy_notes_log: Json | null
          reasoning: string | null
          reproduction: Json | null
          status: string
          updated_at: string
          updated_by: string | null
          user_id: string
          weight_rules: Json | null
        }
        ComputedFields: never
        Insert: {
          alternative_combinations?: string | null
          birth_date?: string | null
          birth_log?: NonNullable<Json>
          birth_notes?: string | null
          blood_type_notes?: string | null
          buyers_info?: string | null
          completion_date?: string | null
          created_at?: string
          deadline_dates?: NonNullable<Json>
          evaluation?: string | null
          expected_date?: string | null
          external_father_name?: string | null
          external_father_pedigree_url?: string | null
          father_id?: string | null
          handover_checklist?: NonNullable<Json>
          id?: string
          images?: string[] | null
          inbreeding_coefficient?: number | null
          kitten_count?: number | null
          mating_date?: string | null
          mating_date_from?: string | null
          mating_date_to?: string | null
          mating_notes?: string | null
          mother_id?: string | null
          mother_weight_log?: Json | null
          name: string
          notes?: string | null
          nrr_registered?: boolean | null
          pregnancy_notes?: string | null
          pregnancy_notes_log?: Json | null
          reasoning?: string | null
          reproduction?: Json | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          weight_rules?: Json | null
        }
        Update: {
          alternative_combinations?: string | null
          birth_date?: string | null
          birth_log?: NonNullable<Json>
          birth_notes?: string | null
          blood_type_notes?: string | null
          buyers_info?: string | null
          completion_date?: string | null
          created_at?: string
          deadline_dates?: NonNullable<Json>
          evaluation?: string | null
          expected_date?: string | null
          external_father_name?: string | null
          external_father_pedigree_url?: string | null
          father_id?: string | null
          handover_checklist?: NonNullable<Json>
          id?: string
          images?: string[] | null
          inbreeding_coefficient?: number | null
          kitten_count?: number | null
          mating_date?: string | null
          mating_date_from?: string | null
          mating_date_to?: string | null
          mating_notes?: string | null
          mother_id?: string | null
          mother_weight_log?: Json | null
          name?: string
          notes?: string | null
          nrr_registered?: boolean | null
          pregnancy_notes?: string | null
          pregnancy_notes_log?: Json | null
          reasoning?: string | null
          reproduction?: Json | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          weight_rules?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "litters_father_id_fkey"
            columns: ["father_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "litters_mother_id_fkey"
            columns: ["mother_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      mating_attempts: {
        Row: {
          cat_id: string
          created_at: string
          id: string
          mating_date: string | null
          mating_date_to: string | null
          notes: string | null
          partner_cat_id: string | null
          partner_name: string
          reproduction: Json | null
          result: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cat_id: string
          created_at?: string
          id?: string
          mating_date?: string | null
          mating_date_to?: string | null
          notes?: string | null
          partner_cat_id?: string | null
          partner_name?: string
          reproduction?: Json | null
          result?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cat_id?: string
          created_at?: string
          id?: string
          mating_date?: string | null
          mating_date_to?: string | null
          notes?: string | null
          partner_cat_id?: string | null
          partner_name?: string
          reproduction?: Json | null
          result?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mating_attempts_cat_id_fkey"
            columns: ["cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mating_attempts_partner_cat_id_fkey"
            columns: ["partner_cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          cattery_name: string | null
          cattery_prefix: string | null
          colour_reference_breed: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          updated_at: string
          user_id: string
          vet_phone: string | null
          website: string | null
          weight_settings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cattery_name?: string | null
          cattery_prefix?: string | null
          colour_reference_breed?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          vet_phone?: string | null
          website?: string | null
          weight_settings?: NonNullable<Json>
        }
        Update: {
          address?: string | null
          cattery_name?: string | null
          cattery_prefix?: string | null
          colour_reference_breed?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          vet_phone?: string | null
          website?: string | null
          weight_settings?: NonNullable<Json>
        }
        Relationships: []
      }
      shows: {
        Row: {
          created_at: string
          date: string | null
          id: string
          location: string | null
          name: string
          notes: string | null
          organization: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string | null
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          organization?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string | null
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          organization?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stud_litters: {
        Row: {
          birth_date: string | null
          breeder: string | null
          created_at: string
          id: string
          kitten_count: number | null
          mother_name: string
          notes: string | null
          offspring: NonNullable<Json>
          sire_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          breeder?: string | null
          created_at?: string
          id?: string
          kitten_count?: number | null
          mother_name: string
          notes?: string | null
          offspring?: NonNullable<Json>
          sire_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          breeder?: string | null
          created_at?: string
          id?: string
          kitten_count?: number | null
          mother_name?: string
          notes?: string | null
          offspring?: NonNullable<Json>
          sire_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stud_litters_sire_id_fkey"
            columns: ["sire_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          status: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          status?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          status?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          auto_kind: string | null
          checked_ids: string[]
          created_at: string
          description: string | null
          due_date: string | null
          health_record_id: string | null
          id: string
          insurance_policy_id: string | null
          priority: string | null
          related_cat_id: string | null
          related_litter_id: string | null
          status: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_kind?: string | null
          checked_ids?: string[]
          created_at?: string
          description?: string | null
          due_date?: string | null
          health_record_id?: string | null
          id?: string
          insurance_policy_id?: string | null
          priority?: string | null
          related_cat_id?: string | null
          related_litter_id?: string | null
          status?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_kind?: string | null
          checked_ids?: string[]
          created_at?: string
          description?: string | null
          due_date?: string | null
          health_record_id?: string | null
          id?: string
          insurance_policy_id?: string | null
          priority?: string | null
          related_cat_id?: string | null
          related_litter_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_health_record_id_fkey"
            columns: ["health_record_id"]
            isOneToOne: true
            referencedRelation: "cat_health_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_insurance_policy_id_fkey"
            columns: ["insurance_policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_related_cat_id_fkey"
            columns: ["related_cat_id"]
            isOneToOne: false
            referencedRelation: "cats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_related_litter_id_fkey"
            columns: ["related_litter_id"]
            isOneToOne: false
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
        ]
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
      waitlist_entries: {
        Row: {
          contact: string | null
          created_at: string
          id: string
          joined_date: string
          litter_id: string | null
          name: string
          updated_at: string
          user_id: string
          wishes: string | null
        }
        ComputedFields: never
        Insert: {
          contact?: string | null
          created_at?: string
          id?: string
          joined_date?: string
          litter_id?: string | null
          name: string
          updated_at?: string
          user_id?: string
          wishes?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          id?: string
          joined_date?: string
          litter_id?: string | null
          name?: string
          updated_at?: string
          user_id?: string
          wishes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_litter_id_fkey"
            columns: ["litter_id"]
            isOneToOne: false
            referencedRelation: "litters"
            referencedColumns: ["id"]
          },
        ]
      }
      weight_alert_acknowledgements: {
        Row: {
          created_at: string
          kitten_id: string
          signature: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kitten_id: string
          signature: string
          user_id: string
        }
        Update: {
          created_at?: string
          kitten_id?: string
          signature?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weight_alert_acknowledgements_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: false
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
        ]
      }
      weight_alert_history: {
        Row: {
          alerts: NonNullable<Json>
          first_seen_at: string
          id: string
          kitten_id: string
          resolved_at: string | null
          signature: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerts: NonNullable<Json>
          first_seen_at?: string
          id?: string
          kitten_id: string
          resolved_at?: string | null
          signature: string
          user_id: string
        }
        Update: {
          alerts?: NonNullable<Json>
          first_seen_at?: string
          id?: string
          kitten_id?: string
          resolved_at?: string | null
          signature?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weight_alert_history_kitten_id_fkey"
            columns: ["kitten_id"]
            isOneToOne: false
            referencedRelation: "kittens"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_ai_quota_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          cattery_name: string
          email: string
          monthly_limit: number
          requested_at: string
          used: number
          user_id: string
        }[]
      }
      admin_set_ai_quota: {
        Args: { _limit: number; _user_id: string }
        Returns: undefined
      }
      ai_quota_status: {
        Args: { _user_id: string }
        Returns: {
          monthly_limit: number
          requested_at: string
          unlimited: boolean
          used: number
        }[]
      }
      can_edit_litter: { Args: { _litter_id: string }; Returns: boolean }
      complete_birth_log: {
        Args: { _birth_date: string; _litter_id: string }
        Returns: undefined
      }
      consume_ai_reading: {
        Args: { _kind: string; _user_id: string }
        Returns: boolean
      }
      edit_mother_weight_entry: {
        Args: {
          _cat_id: string
          _date: string
          _delete?: boolean
          _entry_id: string
          _litter_id: string
          _notes: string
          _weight_kg: number
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_ai_quota: {
        Args: Record<PropertyKey, never>
        Returns: {
          monthly_limit: number
          requested_at: string
          unlimited: boolean
          used: number
        }[]
      }
      prepare_litter_kittens: {
        Args: { _litter_id: string }
        Returns: undefined
      }
      read_litter_weight_contexts: {
        Args: { _litter_ids: string[] }
        Returns: Json
      }
      read_shared_judging_results: {
        Args: { _cat_id?: string; _result_id?: string }
        Returns: Json
      }
      record_weight_alert_state: {
        Args: { _alerts: Json; _kitten_id: string; _signature: string }
        Returns: undefined
      }
      request_more_ai_readings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      retained_cat_candidates: {
        Args: {
          _birth_date?: string
          _chip_number?: string
          _name: string
          _registration_number?: string
        }
        Returns: {
          color: string
          date_of_birth: string
          ems_code: string
          gender: string
          id: string
          name: string
          registration_number: string
          updated_at: string
        }[]
      }
      retained_cat_name: { Args: { _name: string }; Returns: string }
      save_shared_judging_result: {
        Args: {
          _cat_id: string
          _date: string
          _id?: string
          _images?: string[]
          _judge_id?: string
          _my_rating?: number
          _notes?: string
          _ocr_text?: string
          _result?: string
          _show_id?: string
          _structured_result?: Json
        }
        Returns: Json
      }
      shared_cat_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      shared_kitten_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      shared_litter_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      sharing_people: {
        Args: Record<PropertyKey, never>
        Returns: {
          name: string
          user_id: string
        }[]
      }
      user_id_by_email: { Args: { _email: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
