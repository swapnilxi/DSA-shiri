"use client";

const segments = [
  { value: "", label: "All" },
  { value: "Easy", label: "Easy" },
  { value: "Medium", label: "Medium" },
  { value: "Hard", label: "Hard" },
];

export interface DifficultyFilterProps {
  value: string;
  onChange: (next: string) => void;
}

export function DifficultyFilter({ value, onChange }: DifficultyFilterProps) {
  return (
    <div role="group" aria-label="Filter by difficulty" className="arena-segments arena-difficulty-filter">
      {segments.map((segment) => (
        <button
          key={segment.label}
          type="button"
          onClick={() => onChange(segment.value)}
          aria-pressed={segment.value === value}
        >
          {segment.label}
        </button>
      ))}
    </div>
  );
}
