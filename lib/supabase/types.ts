export type PostStatus = "draft" | "published";
export type EnquiryStatus = "new" | "contacted" | "resolved";
export type NotificationStatus = "pending" | "sent" | "failed";

export interface Database {
  public: {
    Tables: {
      posts: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          slug: string;
          title: string;
          excerpt: string | null;
          content: string;
          category: string | null;
          author: string;
          cover_url: string | null;
          cover_alt: string | null;
          meta_title: string | null;
          meta_description: string | null;
          is_featured: boolean;
          status: PostStatus;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          slug: string;
          title: string;
          excerpt?: string | null;
          content?: string;
          category?: string | null;
          author?: string;
          cover_url?: string | null;
          cover_alt?: string | null;
          meta_title?: string | null;
          meta_description?: string | null;
          is_featured?: boolean;
          status?: PostStatus;
          published_at?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          slug?: string;
          title?: string;
          excerpt?: string | null;
          content?: string;
          category?: string | null;
          author?: string;
          cover_url?: string | null;
          cover_alt?: string | null;
          meta_title?: string | null;
          meta_description?: string | null;
          is_featured?: boolean;
          status?: PostStatus;
          published_at?: string | null;
        };
        Relationships: [];
      };
      contact_enquiries: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          email: string;
          firm: string | null;
          service: string | null;
          message: string;
          status: EnquiryStatus;
          notification_status: NotificationStatus;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          email: string;
          firm?: string | null;
          service?: string | null;
          message: string;
          status?: EnquiryStatus;
          notification_status?: NotificationStatus;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name?: string;
          email?: string;
          firm?: string | null;
          service?: string | null;
          message?: string;
          status?: EnquiryStatus;
          notification_status?: NotificationStatus;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      mark_contact_enquiry_notification: {
        Args: {
          p_id: string;
          p_notification_status: "sent" | "failed";
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Post = Database["public"]["Tables"]["posts"]["Row"];
export type ContactEnquiry =
  Database["public"]["Tables"]["contact_enquiries"]["Row"];
