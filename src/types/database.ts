// Hand-written to match supabase/migrations. Once a Supabase project exists you can
// replace this file with: npx supabase gen types typescript --project-id <ref> > src/types/database.ts

export type TeammateRequestStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'closed';
export type TeammatePost = {
  id: string; kind: 'find_team' | 'find_members'; title: string; details: string;
  setting: 'campus' | 'external' | 'online'; location: string; skills: string; slots: number;
  event_date: string | null; state: 'open' | 'complete'; is_hidden: boolean; created_at: string; expires_at: string;
  is_mine: boolean; author_name: string; course: string; year: number; accepted: number; my_request: TeammateRequestStatus | null;
};
export type TeammateRequest = {
  id: string; post_id: string; post_title: string; message: string; status: TeammateRequestStatus;
  created_at: string; updated_at: string; incoming: boolean; requester_name: string; course: string; year: number;
  owner_name: string; post_hidden: boolean; post_open: boolean; contact: string | null;
};
export type TeammateNotification = { id: string; post_id: string; created_at: string; title: string };
export type AdminTeammatePost = TeammatePost & { reports: number; reasons: string[] };

export type UserRole = 'student' | 'club_head' | 'admin';
export type RecruitmentStatus = 'recruiting_now' | 'opens_soon' | 'open_all_year' | 'closed' | 'info_coming';
export type DataLabel = 'confirmed_by_president' | 'university_list' | 'info_coming';
export type AnnouncementScope = 'university' | 'club';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type QuestionStatus = 'new' | 'answered' | 'ignored';

type Table<Row, Insert> = { Row: Row; Insert: Insert; Update: Partial<Insert>; Relationships: [] };

export type Profile = {
  id: string; full_name: string; reg_no: string; course: string; year: number;
  block_place_id: string | null; phone: string; role: UserRole; created_at: string;
};

export type Place = {
  id: string; name: string; category: string; block: string | null; floor: string | null; room: string | null;
  directions_note: string | null; opening_hours: string | null; data_checked_at: string | null;
  is_published: boolean; is_sample: boolean; created_at: string;
};

export type Club = {
  id: string; name: string; category: string | null; short_description: string | null; what_you_do: string[] | null;
  time_commitment: string | null; eligibility: string | null; selection_process: string | null;
  recruitment_status: RecruitmentStatus; recruitment_note: string | null; recruitment_last_date: string | null;
  instagram_url: string | null; register_url: string | null; place_id: string | null; show_president: boolean;
  data_label: DataLabel; data_checked_at: string | null; logo_url: string | null; is_published: boolean; created_at: string;
  events: string[] | null;
};

export type ClubPublic = Omit<Club, 'show_president' | 'is_published' | 'created_at'> & {
  president_name: string | null; faculty_coordinator: string | null;
};

export type ClubContact = { club_id: string; president_name: string | null; faculty_coordinator: string | null };
export type ClubAdmin = { club_id: string; user_id: string };
export type ClubFollow = { user_id: string; club_id: string; created_at: string };

export type Announcement = {
  id: string; scope: AnnouncementScope; club_id: string | null; title: string; body: string; image_url: string | null;
  place_id: string | null; event_date: string | null; is_pinned: boolean; status: ReviewStatus; reject_reason: string | null;
  created_by: string | null; approved_by: string | null; created_at: string; expires_at: string | null; publish_at: string;
};

export type ClubEdit = {
  id: string; club_id: string; changes: Record<string, unknown>; status: ReviewStatus; reject_reason: string | null;
  submitted_by: string | null; reviewed_by: string | null; created_at: string; reviewed_at: string | null;
};

export type ClubSuggestion = { id: string; text: string; status: QuestionStatus; created_at: string };

export type FaqCard = {
  id: string; category: string; question_en: string; question_hi: string | null; question_hinglish: string | null;
  answer: string; place_id: string | null; owner: string | null; data_checked_at: string | null;
  is_published: boolean; is_most_asked: boolean; is_sample: boolean; created_at: string;
};

export type FaqAlias = { id: string; faq_id: string; text: string };

export type UnansweredQuestion = {
  id: string; text_scrubbed: string; times_asked: number; first_seen: string; last_seen: string; status: QuestionStatus;
};

/** votes is null until you vote or the poll closes. */
export type PollOption = { id: string; label: string; votes: number | null };
export type Poll = {
  id: string; question: string; description: string | null; author_name: string | null; created_at: string;
  closes_at: string; is_closed: boolean; is_hidden: boolean; is_mine: boolean; total_votes: number;
  my_option: string | null; options: PollOption[];
};
export type AdminPoll = {
  id: string; question: string; description: string | null; author_name: string | null; created_at: string;
  closes_at: string; is_hidden: boolean; total_votes: number; options: { id: string; label: string; votes: number }[];
  open_reports: number; reasons: string[] | null; author_paused_until: string | null;
};
export type PollAction = 'hide' | 'show' | 'dismiss' | 'delete' | 'pause_author';

export type FeedbackCategory = 'facilities' | 'canteen' | 'events' | 'academics' | 'safety' | 'app' | 'other';
export type FeedbackStatus = 'received' | 'seen' | 'forwarded' | 'done' | 'hidden';
export type Feedback = {
  id: string; category: FeedbackCategory; body: string; status: FeedbackStatus; team_reply: string | null; created_at: string; updated_at: string;
};
export type LfCategory = 'id_card' | 'wallet' | 'phone' | 'earphones' | 'bottle' | 'keys' | 'bag' | 'books' | 'other';
export type LfItem = {
  id: string; kind: 'lost' | 'found'; category: LfCategory; title: string; details: string | null; place_text: string | null;
  happened_on: string; photo_url: string | null; status: 'open' | 'resolved' | 'hidden'; created_at: string;
  poster: string; is_mine: boolean; my_claim: 'pending' | 'accepted' | 'declined' | null; pending_claims: number;
};
export type LfClaim = { id: string; name: string; message: string | null; status: 'pending' | 'accepted' | 'declined'; created_at: string };
export type AdminLfItem = Omit<LfItem, 'poster' | 'is_mine' | 'my_claim' | 'pending_claims'> & { reports: number; claims: number };

type Opt<T, K extends keyof T> =Omit<T, K> & Partial<Pick<T, K>>;

export type Database = {
  public: {
    Tables: {
      app_settings: Table<{ id: boolean; show_sample_data: boolean }, { id?: boolean; show_sample_data?: boolean }>;
      places: Table<Place, Opt<Place, 'id' | 'created_at' | 'is_published' | 'is_sample' | 'block' | 'floor' | 'room' | 'directions_note' | 'opening_hours' | 'data_checked_at'>>;
      profiles: Table<Profile, Opt<Profile, 'role' | 'created_at' | 'block_place_id'>>;
      clubs: Table<Club, Opt<Club, 'id' | 'created_at' | 'recruitment_status' | 'show_president' | 'data_label' | 'is_published' | 'events'>>;
      club_contacts: Table<ClubContact, ClubContact>;
      club_admins: Table<ClubAdmin, ClubAdmin>;
      club_follows: Table<ClubFollow, Opt<ClubFollow, 'user_id' | 'created_at'>>;
      announcements: Table<Announcement, Opt<Announcement, 'id' | 'created_at' | 'is_pinned' | 'status' | 'reject_reason' | 'approved_by' | 'image_url' | 'place_id' | 'event_date' | 'expires_at' | 'publish_at' | 'club_id' | 'created_by'>>;
      club_edits: Table<ClubEdit, Opt<ClubEdit, 'id' | 'created_at' | 'status' | 'reject_reason' | 'submitted_by' | 'reviewed_by' | 'reviewed_at'>>;
      club_suggestions: Table<ClubSuggestion, Opt<ClubSuggestion, 'id' | 'created_at' | 'status'>>;
      faq_cards: Table<FaqCard, Opt<FaqCard, 'id' | 'created_at' | 'is_published' | 'is_most_asked' | 'is_sample'>>;
      faq_aliases: Table<FaqAlias, Opt<FaqAlias, 'id'>>;
      unanswered_questions: Table<UnansweredQuestion, Opt<UnansweredQuestion, 'id' | 'times_asked' | 'first_seen' | 'last_seen' | 'status'>>;
    };
    Views: {
      clubs_public: { Row: ClubPublic; Relationships: [] };
    };
    Functions: {
      register_push_device: { Args: { p_token: string; p_platform: string }; Returns: undefined };
      unregister_push_device: { Args: { p_token: string }; Returns: undefined };
      save_teammate_post: { Args: { p_id: string | null; p_kind: string; p_title: string; p_details: string; p_setting: string; p_location: string; p_skills: string; p_slots: number; p_date?: string | null }; Returns: string };
      list_teammate_posts: { Args: { p_mine?: boolean }; Returns: TeammatePost[] };
      get_teammate_post: { Args: { p_id: string }; Returns: TeammatePost | null };
      request_teammate: { Args: { p_post: string; p_message: string; p_contact: string; p_consent: boolean }; Returns: string };
      respond_teammate: { Args: { p_request: string; p_accept: boolean; p_contact?: string | null; p_consent?: boolean }; Returns: undefined };
      withdraw_teammate: { Args: { p_request: string }; Returns: undefined };
      manage_teammate_post: { Args: { p_post: string; p_action: 'close' | 'reopen' | 'delete' }; Returns: undefined };
      my_teammate_requests: { Args: { p_post?: string | null }; Returns: TeammateRequest[] };
      my_teammate_notifications: { Args: Record<string, never>; Returns: TeammateNotification[] };
      report_teammate_post: { Args: { p_post: string; p_reason: string }; Returns: undefined };
      admin_teammate_posts: { Args: Record<string, never>; Returns: AdminTeammatePost[] };
      admin_moderate_teammate: { Args: { p_post: string; p_action: 'hide' | 'show' | 'dismiss' }; Returns: undefined };
      create_club_notice: { Args: { p_club: string; p_title: string; p_body: string; p_image?: string | null; p_date?: string | null; p_place?: string | null }; Returns: string };
      edit_club_notice: { Args: { p_notice: string; p_title: string; p_body: string; p_image?: string | null; p_date?: string | null; p_place?: string | null }; Returns: undefined };
      delete_club_notice: { Args: { p_notice: string }; Returns: undefined };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      admin_list_users: {
        Args: Record<string, never>;
        Returns: { id: string; full_name: string; course: string; year: number; role: UserRole }[];
      };
      admin_set_role: { Args: { p_user: string; p_role: UserRole }; Returns: undefined };
      admin_link_club_head: { Args: { p_club: string; p_reg_no: string }; Returns: string };
      setup_club_account: { Args: { p_full_name: string; p_course: string; p_year: number; p_phone: string }; Returns: undefined };
      report_unanswered: { Args: { p_text: string }; Returns: undefined };
      admin_apply_club_edit: { Args: { p_edit: string }; Returns: undefined };
      ask_search: {
        Args: { p_query: string };
        Returns: { kind: 'faq' | 'place'; id: string; score: number; title: string; answer: string | null; place_id: string | null }[];
      };
      list_polls: { Args: { p_mine?: boolean }; Returns: Poll[] };
      create_poll: {
        Args: { p_question: string; p_description: string; p_options: string[]; p_hours: number; p_show_name: boolean };
        Returns: string;
      };
      vote_poll: { Args: { p_poll: string; p_option: string }; Returns: undefined };
      report_poll: { Args: { p_poll: string; p_reason: string }; Returns: undefined };
      delete_my_poll: { Args: { p_poll: string }; Returns: undefined };
      admin_list_polls: { Args: Record<string, never>; Returns: AdminPoll[] };
      admin_moderate_poll: { Args: { p_poll: string; p_action: PollAction; p_days?: number }; Returns: undefined };
      send_feedback: { Args: { p_category: FeedbackCategory; p_body: string }; Returns: string };
      my_feedback: { Args: Record<string, never>; Returns: Feedback[] };
      admin_list_feedback: { Args: Record<string, never>; Returns: Feedback[] };
      admin_update_feedback: { Args: { p_id: string; p_status: FeedbackStatus; p_reply: string }; Returns: undefined };
      list_lost_found: { Args: Record<string, never>; Returns: LfItem[] };
      post_lost_found: {
        Args: { p_kind: 'lost' | 'found'; p_category: LfCategory; p_title: string; p_details: string; p_place: string; p_date: string | null; p_photo: string | null };
        Returns: string;
      };
      claim_lost_found: { Args: { p_item: string; p_message: string }; Returns: undefined };
      lost_found_claims_for: { Args: { p_item: string }; Returns: LfClaim[] };
      lost_found_my_match: { Args: { p_item: string }; Returns: string | null };
      respond_lost_found_claim: { Args: { p_claim: string; p_accept: boolean }; Returns: undefined };
      close_lost_found: { Args: { p_item: string }; Returns: undefined };
      report_lost_found: { Args: { p_item: string }; Returns: undefined };
      admin_list_lost_found: { Args: Record<string, never>; Returns: AdminLfItem[] };
      admin_set_lost_found_status: { Args: { p_item: string; p_status: 'open' | 'resolved' | 'hidden' }; Returns: undefined };
      event_going_info: { Args: { p_notice: string }; Returns: { going: number; mine: boolean }[] };
      set_event_going: { Args: { p_notice: string; p_going: boolean }; Returns: undefined };
    };
    Enums: {
      user_role: UserRole;
      recruitment_status: RecruitmentStatus;
      data_label: DataLabel;
      announcement_scope: AnnouncementScope;
      review_status: ReviewStatus;
      question_status: QuestionStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
