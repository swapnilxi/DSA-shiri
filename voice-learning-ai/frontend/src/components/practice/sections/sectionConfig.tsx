import type { ReactNode } from "react";
import { Lightbulb, Link2, Map, Puzzle, Star, Target, Telescope } from "lucide-react";
import type { SectionKey } from "./types";

export interface StudySectionConfig {
  key: SectionKey;
  icon: ReactNode;
  label: string;
  desc: string;
  iconBg: string;
  iconColor: string;
}

export const STUDY_SECTIONS: StudySectionConfig[] = [
  {
    key: "hints",
    icon: <Lightbulb size={18} />,
    label: "Progressive Hints",
    desc: "Subtle nudges to explicit step-by-step clues",
    iconBg: "bg-[#FF9500]/15 border-[#FF9500]/25",
    iconColor: "text-[#FF9500]",
  },
  {
    key: "concepts",
    icon: <Puzzle size={18} />,
    label: "Core Knowledge",
    desc: "Algorithmic patterns and theoretical prerequisites",
    iconBg: "bg-[#0A84FF]/15 border-[#0A84FF]/25",
    iconColor: "text-[#0A84FF]",
  },
  {
    key: "approach",
    icon: <Map size={18} />,
    label: "Approach Guide",
    desc: "Optimal engineering walkthrough & trade-offs",
    iconBg: "bg-[#5E5CE6]/15 border-[#5E5CE6]/25",
    iconColor: "text-[#5E5CE6]",
  },
  {
    key: "sample_answer",
    icon: <Star size={18} />,
    label: "Sample Solution",
    desc: "FAANG model explanation with key takeaways",
    iconBg: "bg-[#FFD60A]/15 border-[#FFD60A]/25",
    iconColor: "text-[#FFD60A]",
  },
  {
    key: "followups",
    icon: <Link2 size={18} />,
    label: "Follow-up Questions",
    desc: "Probe deeper into scaling, concurrency, and trade-offs",
    iconBg: "bg-[#AF52DE]/15 border-[#AF52DE]/25",
    iconColor: "text-[#AF52DE]",
  },
  {
    key: "deep_dive",
    icon: <Telescope size={18} />,
    label: "Deep Dive Architecture",
    desc: "Real-world production systems and mental models",
    iconBg: "bg-[#30B0C7]/15 border-[#30B0C7]/25",
    iconColor: "text-[#30B0C7]",
  },
  {
    key: "quiz",
    icon: <Target size={18} />,
    label: "Knowledge Check Quiz",
    desc: "Interactive 4-question micro-assessment",
    iconBg: "bg-[#34C759]/15 border-[#34C759]/25",
    iconColor: "text-[#34C759]",
  },
];

export const QUICK_PROMPTS = [
  "Give me a subtle hint without spoiling the optimal approach",
  "What data structures provide optimal time-space trade-offs?",
  "What subtle edge cases would a FAANG interviewer look for?",
  "Explain the mathematical proof or invariant for this problem",
  "How should I structure my live communication during this interview?",
];
