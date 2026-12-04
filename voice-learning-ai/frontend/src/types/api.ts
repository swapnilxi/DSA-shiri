/**
 * API contract — the single source of truth for request/response shapes.
 *
 * Everything the browser sends or receives from the NextLevel API is typed here.
 * `lib/api.ts` re-exports these for existing imports; new modules (Lab, Today)
 * should import from `@/types/api` directly.
 *
 * Naming is snake_case on the wire to match the FastAPI service, and must not be
 * mixed with camelCase inside a single payload.
 */

// ── Questions & sessions ──────────────────────────────────────────────────────

export interface Question {
  source_file?: string | null;
  expected_keywords?: string | null;
  id: number;
  topic: string;
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  company?: string;
  category?: string;
  practice_category?: string;
}

export interface Session {
  id: number;
  title: string;
  topic: string;
  follow_up_mode?: boolean;
  status: "active" | "completed" | "abandoned";
  total_score?: number;
  started_at: string;
  ended_at?: string;
}

export interface SessionResponse {
  id: number;
  question_id: number;
  topic: string;
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  transcript: string;
  audio_duration: number;
  total: number;
  technical_correctness: number;
  depth_completeness: number;
  communication_clarity: number;
  problem_solving: number;
  llm_feedback: string;
  followup_report?: FollowupReport | null;
}

export interface GeneratedQuestion {
  topic: string;
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  company: string;
  category: string;
  expected_keywords: string;
}

// ── Follow-ups ────────────────────────────────────────────────────────────────

export interface FollowupTurn {
  round: number;
  interviewer_prompt: string;
  candidate_answer: string;
  understanding_score: number;
  coach_feedback: string;
  deeper_explanation: string;
  hint: string;
  next_question: string;
  what_they_now_understand: string[];
  remaining_gaps: string[];
}

export interface FollowupReport {
  understanding_score: number;
  overall_assessment: string;
  strengths: string[];
  remaining_gaps: string[];
  concepts_mastered: string[];
  concepts_to_review: string[];
  recommended_drills: string[];
  ideal_answer_extension: string;
  rounds_completed?: number;
  turns?: FollowupTurn[];
}

export interface PracticeFollowupResponse {
  round: number;
  complete: boolean;
  transcript: string;
  assistant_text: string;
  audio_b64: string | null;
  understanding_score: number;
  report: FollowupReport | null;
  turns: FollowupTurn[];
}

// ── Engineering Lab (code submissions) ────────────────────────────────────────

export interface CodeReviewEvaluation {
  status: "accepted" | "needs_revision";
  correctness_score: number;
  efficiency_score: number;
  time_complexity: string;
  space_complexity: string;
  feedback: string;
  strengths: string[];
  edge_cases: string[];
  optimizations: string[];
}

export interface CodeSubmissionResponse {
  submission_id: number;
  evaluation: CodeReviewEvaluation;
  xp_earned: number;
  new_total_xp: number;
  level: number;
  streak_days: number;
  next_review_days: number;
  topic: string;
}

export interface DsaSubmissionRecord {
  id: number;
  question_id: number;
  code: string;
  language: string;
  status: "accepted" | "needs_revision" | "failed";
  efficiency_score: number;
  correctness_score: number;
  xp_earned: number;
  feedback: string;
  time_complexity: string;
  space_complexity: string;
  strengths: string[];
  edge_cases: string[];
  optimizations: string[];
  submitted_at: string;
  next_review_at?: string;
  /** Whether THIS attempt earned the one-off solve reward (Phase 2.2.2). */
  solve_awarded?: boolean;
  /** Whether the question has been solved at all, regardless of which attempt. */
  question_solved?: boolean;
}

// ── Progress & learning state ─────────────────────────────────────────────────

export interface LearningProfileState {
  id?: number;
  total_xp: number;
  level: number;
  streak_days: number;
  last_active_date?: string;
  achievements: string[];
  solved_count: number;
  due_revisions: {
    id: number;
    question_id: number;
    question: string;
    topic: string;
    difficulty: string;
    submitted_at: string;
    next_review_at: string;
  }[];
  daily_quest: Question | null;
  nova_message: string;
}

/**
 * Per-topic totals for the DSA question bank. `solved` counts questions whose
 * one-off solve reward has been granted; the backend applies no ranking or
 * unlock rules to it.
 */
export interface TopicProgress {
  topic: string;
  total: number;
  solved: number;
}

export interface TopicMastery {
  topic: string;
  avg_score: number;
  attempts: number;
  last_practiced?: string;
}

/**
 * DSA coding mastery — a separate evidence stream from interview mastery.
 * Written only by AI-reviewed code submissions, never by interview scoring.
 */
export interface DsaTopicMastery {
  topic: string;
  avg_score: number;
  attempts: number;
  last_practiced?: string;
}

export interface SessionAnalysis {
  summary: string;
  strengths: string[];
  weak_areas: {
    topic: string;
    reason: string;
    study_topics: string[];
    how_to_improve: string;
  }[];
  per_question: {
    index: number;
    score: number;
    what_was_good: string;
    what_was_missing: string;
    ideal_outline: string;
  }[];
  learning_plan: { priority: number; action: string }[];
  readiness: "Strong" | "Needs Work" | "Not Ready";
}

export interface FaangDimensionFeedback {
  passed_bar: boolean;
  assessment: string;
  top_gap: string;
  fix: string;
}

export interface FaangFeedback {
  hiring_verdict: string;
  overall_impression: string;
  dimension_feedback: {
    technical_correctness: FaangDimensionFeedback;
    depth_completeness: FaangDimensionFeedback;
    communication_clarity: FaangDimensionFeedback;
    problem_solving: FaangDimensionFeedback;
  };
  interview_specific_gaps: string[];
  two_week_action_plan: { day: string; action: string }[];
  one_thing_to_do_today: string;
}

export interface Stats {
  sessions_completed: number;
  total_answers: number;
  avg_score: number;
  top_topics: { topic: string; avg_score: number }[];
  weak_topics: { topic: string; avg_score: number }[];
}

// ── Resumes ───────────────────────────────────────────────────────────────────

export interface ResumeEntry {
  id: number;
  filename: string;
  questions_generated: number;
  uploaded_at: string;
  preview?: string;
}

// ── Settings & health ─────────────────────────────────────────────────────────

export interface AppSettings {
  ollama_model: string;
  stt_engine: "whisper" | "moonshine" | "groq" | "deepgram";
  tts_engine: "kokoro" | "apple" | "cartesia" | "piper" | "deepgram";
  whisper_model: string;
  moonshine_model: string;
  tts_voice: string;
  deepseek_configured: boolean;
  gemini_configured: boolean;
  cartesia_configured: boolean;
  cartesia_model: string;
  cartesia_voice_id: string;
  deepgram_configured: boolean;
  deepgram_model: string;
  groq_configured: boolean;
  groq_stt_model: string;
  deepgram_stt_model: string;
}

export interface HealthStatus {
  status: string;
  ollama_model: string;
  ollama_available: boolean;
  available_models: string[];
  whisper_model: string;
  tts_engine: "kokoro" | "apple" | "cartesia" | "piper" | "deepgram";
  tts_voice: string;
  deepseek_configured: boolean;
  gemini_configured: boolean;
  cartesia_configured: boolean;
  cartesia_model: string;
  cartesia_voice_id: string;
  deepgram_configured: boolean;
  deepgram_model: string;
  stt_engine: "whisper" | "moonshine" | "groq" | "deepgram";
  moonshine_model: string;
  groq_configured: boolean;
  groq_stt_model: string;
  deepgram_stt_model: string;
}
