---
name: nextlevel-ui
description: >-
  NextLevel voice-learning app — design system reference, component patterns,
  and UI conventions. Use whenever building, editing, or reviewing any frontend
  code in the voice-learning-ai/frontend directory. Contains token reference,
  existing component inventory, page layout conventions, and NextLevel-specific
  UX patterns.
---

# NextLevel UI Design System

This skill is the single source of truth for all UI work in the
`voice-learning-ai/frontend` Next.js project.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 App Router |
| Styling | Tailwind CSS (config: `frontend/tailwind.config.ts`) |
| Icons | `lucide-react` — always import from here, no other icon libs |
| State | React hooks — no Redux, no Zustand |
| API | `src/lib/api.ts` — the single API client |
| Fonts | Inter (via Next.js `localFont`) |

---

## Design Tokens (CSS Variables → Tailwind Utility)

### Surfaces (dark navy hierarchy)
```
bg-surface-0        → #060b18  page background
bg-surface-1        → #0c1428  raised panels, sidebars
bg-surface-2        → #141d36  cards, inputs, dropdowns
bg-surface-3        → #1c2748  hover states, active chips
```

### Borders
```
border-border-subtle  → rgba(255,255,255,0.06)  dividers
border-border-default → rgba(255,255,255,0.10)  default card borders
border-border-strong  → rgba(255,255,255,0.14)  hover borders
border-border-accent  → rgba(96,165,250,0.28)   focused borders
```

### Accent & Brand
```
text/bg/border-accent         → #60a5fa  electric blue — primary brand
text/bg/border-accent-bright  → #93bbfd  lighter blue — hover states
text/bg/border-gold           → #fbbf24  warm gold — highlights, XP
```

### Status
```
text/bg/border-status-ok    → #34d399  success, correct, online
text/bg/border-status-warn  → #fbbf24  caution, in-progress
text/bg/border-status-error → #f87171  error, wrong, destructive
```

### Text
```
text-text-primary    → #f1f5f9  headings, body
text-text-secondary  → #94a3b8  supporting labels
text-text-muted      → #64748b  captions, placeholders
text-text-accent     → #93bbfd  links, accent text
```

---

## Component Inventory

### Existing components (`src/components/`)

| File | Purpose |
|---|---|
| `ui/NavBar.tsx` | Top navigation bar (hidden in `/interview`) |
| `ui/Breadcrumbs.tsx` | Page breadcrumb trail |
| `ui/NovaBadge.tsx` | Nova AI brand badge |
| `ui/Shell.tsx` | Page shell wrapper |
| `ui/ToastContext.tsx` | Toast notification provider + hook |
| `ui/WisdomModal.tsx` | Wisdom/tip modal dialog |
| `interview/InterviewRoom.tsx` | Full-screen interview UI |
| `interview/Waveform.tsx` | Audio waveform visualizer |
| `interview/ScoreOverlay.tsx` | Score breakdown overlay |
| `interview/TranscriptPanel.tsx` | Live transcript display |

---

## Page Layout Conventions

### Full-screen pages (Interview, Practice)
```tsx
<div className="h-screen bg-surface-0 text-text-primary flex flex-col overflow-hidden">
  <TopBar />       {/* shrink-0, border-b border-border-subtle */}
  <main className="flex-1 overflow-hidden flex ...">
    {/* content */}
  </main>
  <BottomBar />    {/* shrink-0, border-t border-border-subtle */}
</div>
```

### Content pages (Dashboard, Settings)
```tsx
<div className="min-h-screen bg-surface-0 text-text-primary">
  <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
    {sections}
  </div>
</div>
```

---

## Reusable UI Snippets

### Standard Card
```tsx
<div className="rounded-xl border border-border-default bg-surface-1 p-4 space-y-3
                hover:border-border-strong transition-colors duration-150">
  ...
</div>
```

### Section Header
```tsx
<div className="flex items-center justify-between mb-4">
  <div>
    <h2 className="text-base font-semibold text-text-primary">{title}</h2>
    <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>
  </div>
  {action}
</div>
```

### Difficulty Badge
```tsx
const DIFF_COLORS = {
  Easy:   "text-status-ok   bg-status-ok/10   border-status-ok/30",
  Medium: "text-status-warn bg-status-warn/10 border-status-warn/30",
  Hard:   "text-status-error bg-status-error/12 border-status-error/30",
};
<span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${DIFF_COLORS[difficulty]}`}>
  {difficulty}
</span>
```

### Primary Button
```tsx
<button className="flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-bright
                   rounded-xl text-sm font-semibold text-white transition-colors
                   shadow-lg shadow-accent/20 disabled:opacity-40 disabled:cursor-not-allowed">
  <Icon size={16} />
  Label
</button>
```

### Ghost/Secondary Button
```tsx
<button className="flex items-center gap-2 px-3 py-2 bg-surface-2 hover:bg-surface-3
                   border border-border-default hover:border-border-strong
                   rounded-lg text-sm text-text-secondary hover:text-text-primary
                   transition-colors">
  Label
</button>
```

### Destructive Button
```tsx
<button className="flex items-center gap-2 px-3 py-2
                   bg-status-error/10 hover:bg-status-error
                   border border-status-error/30 hover:border-status-error
                   rounded-lg text-sm text-status-error hover:text-white
                   transition-all">
  <Trash2 size={14} />
  Delete
</button>
```

### Input Field
```tsx
<input
  className="w-full px-3 py-2 bg-surface-2 border border-border-default rounded-lg
             text-sm text-text-primary placeholder:text-text-muted
             focus:outline-none focus:border-border-accent focus:ring-1 focus:ring-accent/20
             hover:border-border-strong transition-colors"
  placeholder="…"
/>
```

### Status Chip
```tsx
{/* ok / warn / error */}
<span className="flex items-center gap-1.5 text-xs font-medium text-status-ok">
  <span className="w-1.5 h-1.5 rounded-full bg-status-ok" />
  Online
</span>
```

### Spinner
```tsx
<div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
```

### Empty State
```tsx
<div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
  <div className="w-12 h-12 rounded-2xl bg-surface-2 border border-border-default
                  flex items-center justify-center text-text-muted">
    <Icon size={22} />
  </div>
  <div>
    <p className="text-sm font-semibold text-text-primary">{title}</p>
    <p className="text-xs text-text-muted mt-1 max-w-xs leading-relaxed">{description}</p>
  </div>
  {action}
</div>
```

### Stat Card (Dashboard KPI)
```tsx
<div className="rounded-xl border border-border-default bg-surface-1 p-4">
  <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">{label}</p>
  <p className="text-2xl font-bold text-text-primary">{value}</p>
  {trend && <p className="text-xs text-status-ok mt-1">{trend}</p>}
</div>
```

### Section Divider with Label
```tsx
<div className="flex items-center gap-3 py-2">
  <div className="flex-1 h-px bg-border-subtle" />
  <span className="text-xs text-text-muted font-medium uppercase tracking-wider">{label}</span>
  <div className="flex-1 h-px bg-border-subtle" />
</div>
```

### Collapsible Section (Accordion style used in Practice page)
```tsx
<div className="border border-border-default rounded-xl overflow-hidden">
  <button
    onClick={() => setOpen(o => !o)}
    className="w-full flex items-center justify-between px-4 py-3
               hover:bg-surface-2/60 transition-colors text-left"
  >
    <span className="text-sm font-medium text-text-primary">{title}</span>
    <ChevronDown size={16} className={`text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
  </button>
  {open && (
    <div className="px-4 pb-4 pt-2 border-t border-border-subtle">
      {children}
    </div>
  )}
</div>
```

---

## XP / Gamification UI Patterns

### XP Toast (animated entry)
```tsx
{xpToast && (
  <div className="fixed top-6 right-6 z-[100] animate-bounce">
    <div className="bg-gradient-to-br from-accent to-accent-bright border border-accent/50
                    rounded-2xl px-5 py-3.5 shadow-2xl shadow-indigo-900/50 flex items-center gap-3">
      <span className="text-2xl">✨</span>
      <div>
        <p className="text-white font-extrabold text-sm">+{xpToast.xp} XP earned!</p>
        <p className="text-accent-bright text-xs">Level {xpToast.level} · Keep it up!</p>
      </div>
    </div>
  </div>
)}
```

### Streak Badge
```tsx
<span className="flex items-center gap-1 px-2 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold text-xs font-semibold">
  🔥 {streak} day streak
</span>
```

### Progress Bar
```tsx
<div className="w-full bg-surface-3 rounded-full h-1.5">
  <div
    className="bg-gradient-to-r from-accent to-accent-bright h-1.5 rounded-full transition-all duration-500"
    style={{ width: `${pct}%` }}
  />
</div>
```

---

## Voice / Audio UI Patterns

### Recording Indicator
```tsx
<div className="relative">
  {isRecording && (
    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-status-error rounded-full animate-ping" />
  )}
  <button
    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
      isRecording
        ? "bg-status-error scale-105 shadow-lg shadow-red-600/40"
        : "bg-accent hover:bg-accent-bright shadow-lg shadow-indigo-600/30"
    }`}
  >
    <Mic size={22} className="text-white" />
  </button>
</div>
```

### Nova AI Avatar
```tsx
<div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-accent via-accent to-accent-bright
                flex items-center justify-center text-4xl shadow-2xl shadow-indigo-600/30">
  🤖
</div>
```

---

## Anti-Patterns — Never Do These

- ❌ `text-white` — use `text-text-primary`
- ❌ `bg-gray-900` / `bg-slate-800` — use `bg-surface-*` tokens
- ❌ `className="..."` with 15+ Tailwind classes on one element — extract to a component
- ❌ Inline `style={{ color: "#fff" }}` — use Tailwind
- ❌ `z-index: 9999` — use the z-index scale (10 / 20 / 30 / 40 / 50 / 100)
- ❌ `key={index}` on list items — always use stable IDs
- ❌ Missing `disabled` state handling on buttons
- ❌ Missing `loading` state handling on async actions
- ❌ Tailwind class strings built with string interpolation: `` `text-${color}` `` — Tailwind can't purge dynamic classes; use full class names in objects/maps

---

## File Locations for New UI Work

| What | Where |
|---|---|
| New shared component | `src/components/ui/MyComponent.tsx` |
| New interview component | `src/components/interview/MyComponent.tsx` |
| New page | `src/app/<route>/page.tsx` |
| New hook | `src/hooks/useMyHook.ts` |
| New API method | `src/lib/api.ts` (append to the `api` object) |
| Global CSS / new token | `src/app/globals.css` + `tailwind.config.ts` |
