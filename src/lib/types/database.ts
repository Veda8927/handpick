export type UserRole = "customer" | "provider" | "admin";
export type ProviderStatus = "draft" | "pending" | "approved" | "rejected" | "needs_revision" | "suspended";
export type SpecialtyType =
  | "cuts_styling"
  | "color"
  | "curly_textured"
  | "braids_locs"
  | "extensions"
  | "beard_grooming";
export type PhotoCategory =
  | "cuts"
  | "color"
  | "curly"
  | "braids"
  | "events"
  | "other";
export type BookingServiceType = "salon_visit" | "home_visit";
export type BookingStatus =
  | "pending"
  | "confirmed"
  | "auto_cancelled"
  | "cancelled_by_customer"
  | "cancelled_by_provider"
  | "completed"
  | "flagged";
export type BadgeType =
  | "satisfaction_guarantee"
  | "new_verified"
  | "verified_pro";
export type BadgeStatus = "active" | "revoked" | "expired";
export type ScheduleExceptionType = "closed" | "custom_hours";

export interface User {
  id: string;
  email: string;
  full_name: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Provider {
  id: string;
  user_id: string;
  slug: string;
  bio: string | null;
  years_experience: number | null;
  instagram_url: string | null;
  status: ProviderStatus;
  admin_notes: string | null;
  salon_address_full: string | null;
  salon_neighbourhood: string | null;
  salon_lat: number | null;
  salon_lng: number | null;
  home_visits_enabled: boolean;
  home_visit_radius_miles: number | null;
  home_visit_surcharge: number | null;
  parking_note: string | null;
  cover_url: string | null;
  satisfaction_guarantee_active: boolean;
  satisfaction_guarantee_approved_at: string | null;
  cancellation_strikes: number;
  response_rate_percent: number | null;
  avg_rating: number | null;
  review_count: number;
  profile_views: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProviderSpecialty {
  id: string;
  provider_id: string;
  specialty: SpecialtyType;
  created_at: string;
}

export interface PortfolioPhoto {
  id: string;
  provider_id: string;
  storage_url: string;
  category: PhotoCategory;
  is_before_after: boolean;
  pair_id: string | null;
  sort_order: number;
  created_at: string;
}

export interface ServiceTemplate {
  id: string;
  name: string;
  category: string;
  suggested_duration_mins: number | null;
  sort_order: number;
}

export interface ProviderService {
  id: string;
  provider_id: string;
  template_id: string | null;
  custom_name: string | null;
  description: string | null;
  price: number;
  duration_mins: number;
  buffer_after_mins: number;
  home_visit_available: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PricingRule {
  id: string;
  provider_id: string;
  name: string;
  adjustment_percent: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderWeeklyHours {
  provider_id: string;
  day_of_week: number;
  shift_index: number;
  open_at: string;
  close_at: string;
  pricing_rule_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderScheduleException {
  id: string;
  provider_id: string;
  exception_date: string;
  type: ScheduleExceptionType;
  open_at: string | null;
  close_at: string | null;
  pricing_rule_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  customer_id: string;
  provider_id: string;
  service_id: string;
  /** Generated column derived from starts_at in America/Denver */
  booking_date: string;
  starts_at: string;
  ends_at: string;
  base_price: number;
  adjusted_price: number;
  applied_pricing_rule_id: string | null;
  service_type: BookingServiceType;
  customer_address: string | null;
  customer_note: string | null;
  agreed_price: number;
  home_visit_surcharge: number;
  status: BookingStatus;
  pending_expires_at: string | null;
  satisfaction_guarantee_used: boolean;
  misuse_flag_raised: boolean;
  misuse_flag_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Rating {
  id: string;
  booking_id: string;
  customer_id: string;
  provider_id: string;
  stars: number;
  review_text: string | null;
  photo_url: string | null;
  provider_response: string | null;
  is_visible: boolean;
  created_at: string;
  expires_at: string | null;
}

export interface Badge {
  id: string;
  provider_id: string;
  badge_type: BadgeType;
  status: BadgeStatus;
  granted_at: string;
  granted_by: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  trigger_event: string;
  reference_id: string | null;
  sent_at: string;
  email_status: "sent" | "delivered" | "failed";
}

// Extended types with relations (for queries with joins)
export interface ProviderWithUser extends Provider {
  users: User;
}

export interface ProviderWithDetails extends Provider {
  users: User;
  provider_specialties: ProviderSpecialty[];
  portfolio_photos: PortfolioPhoto[];
  provider_services: ProviderService[];
  badges: Badge[];
}

export interface BookingWithDetails extends Booking {
  users: User;
  providers: Provider;
  provider_services: ProviderService;
}

export interface RatingWithDetails extends Rating {
  users: User;
  bookings: Booking;
}
