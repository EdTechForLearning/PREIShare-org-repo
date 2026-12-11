// Database types for the Supabase client.
// Mirrors supabase/migrations/20250321000000_sponsors_properties_rls.sql,
// 20250315000000_enable_pgvector_properties.sql (embedding columns) and
// docs/data-model/property-listings-schema.md. If the table changes, change
// the migration (as a new file), the design doc and this file together.
import type { CurrencyCode, ListingStatus, PropertyType } from '../../types'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      property_listings: {
        Row: {
          id: string
          owner_id: string
          title: string
          summary: string | null
          property_type: PropertyType
          street: string
          unit: string | null
          city: string
          region: string | null
          postal_code: string | null
          country: string
          asking_price: number | null
          currency: CurrencyCode
          status: ListingStatus
          created_at: string
          updated_at: string
          // pgvector column (1536 numbers). The API returns and accepts it as text such as
          // "[0.1,0.2,...]". NULL until generated. Never select it for the browser.
          embedding: string | null
          embedding_model: string | null
        }
        Insert: {
          // The database fills in id, created_at and updated_at.
          id?: string
          // Defaults to the signed-in user. The insert policy rejects any other id.
          owner_id?: string
          title: string
          summary?: string | null
          property_type: PropertyType
          street: string
          unit?: string | null
          city: string
          region?: string | null
          postal_code?: string | null
          country?: string
          asking_price?: number | null
          currency?: CurrencyCode
          status?: ListingStatus
          created_at?: string
          updated_at?: string
          // Write both together (the table rejects one without the other).
          embedding?: string | null
          embedding_model?: string | null
        }
        Update: {
          id?: string
          owner_id?: string
          title?: string
          summary?: string | null
          property_type?: PropertyType
          street?: string
          unit?: string | null
          city?: string
          region?: string | null
          postal_code?: string | null
          country?: string
          asking_price?: number | null
          currency?: CurrencyCode
          status?: ListingStatus
          created_at?: string
          updated_at?: string
          embedding?: string | null
          embedding_model?: string | null
        }
        Relationships: []
      }
      // supabase/migrations/20260415000000_saved_properties.sql
      // Contract: docs/saved-properties/data-model.md. One row = one saved listing
      // for one signed-in investor. user_id defaults to auth.uid() in the database.
      saved_properties: {
        Row: {
          id: string
          user_id: string
          property_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          property_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          property_id?: string
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      // supabase/migrations/20250315000001_match_properties_function.sql
      // Contract: docs/match-properties-contract.md
      match_properties: {
        Args: {
          // The search text as a vector, written as text: "[0.1,0.2,...]" (1536 numbers).
          query_embedding: string
          // Default 5. The function clamps it to 1..20.
          match_count?: number
        }
        // Best match first. similarity = 1 - cosine distance, so HIGHER = BETTER.
        // The embedding itself is never returned.
        Returns: {
          id: string
          title: string
          summary: string | null
          property_type: PropertyType
          city: string
          region: string | null
          asking_price: number | null
          currency: CurrencyCode
          similarity: number
        }[]
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type PropertyListingRow = Database['public']['Tables']['property_listings']['Row']
export type PropertyListingInsert = Database['public']['Tables']['property_listings']['Insert']
export type PropertyListingUpdate = Database['public']['Tables']['property_listings']['Update']
