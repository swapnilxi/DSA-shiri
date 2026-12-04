import type { PracticeSectionType } from "@/lib/api";

export type SectionKey = PracticeSectionType;

export interface SectionState {
  open: boolean;
  generated: boolean;
  loading: boolean;
  content: unknown;
  error: string | null;
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface DeepDiveData {
  tldr: string;
  real_world_scenarios: {
    title: string;
    context: string;
    how_it_applies: string;
    what_breaks_without_it: string;
  }[];
  core_concepts: {
    name: string;
    one_liner: string;
    deep_explanation: string;
    analogy: string;
  }[];
  mental_model: string;
  common_misconceptions: string[];
  how_experts_think_about_it: string;
  rabbit_holes: string[];
}
