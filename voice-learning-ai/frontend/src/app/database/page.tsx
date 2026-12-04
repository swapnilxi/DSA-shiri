"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Database, RefreshCw, ChevronUp, ChevronDown,
  Download, Trash2, Plus, Edit2, X, Save, Check, Upload, FileText, CheckCircle2,
} from "lucide-react";
import { api } from "@/lib/api";
import { AppDialog } from "@/components/ui/AppDialog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";


type Row = Record<string, unknown>;

interface TableData {
  table: string;
  columns: string[];
  rows: Row[];
  count: number;
}

interface QuestionForm {
  topic: string;
  question: string;
  difficulty: string;
  company: string;
  category: string;
  expected_keywords: string;
}

const EMPTY_FORM: QuestionForm = {
  topic: "", question: "", difficulty: "Medium",
  company: "", category: "", expected_keywords: "",
};

const TABLES = [
  { name: "questions",     label: "Questions",     desc: "Loaded question bank" },
  { name: "sessions",      label: "Sessions",      desc: "Every interview session" },
  { name: "responses",     label: "Responses",     desc: "Your spoken answers (transcribed)" },
  { name: "scores",        label: "Scores",        desc: "Per-answer rubric scores" },
  { name: "topic_mastery", label: "Topic Mastery", desc: "Rolling averages per topic" },
];

const SCORE_COLS = new Set([
  "total", "technical_correctness", "depth_completeness",
  "communication_clarity", "problem_solving", "avg_score",
]);

function defaultColumnWidth(column: string) {
  if (column === "id") return 70;
  if (column === "question") return 520;
  if (["transcript", "llm_feedback", "expected_keywords"].includes(column)) return 360;
  if (column.endsWith("_at")) return 180;
  return 160;
}

export default function DatabasePage() {
  const router = useRouter();
  const [activeTable, setActiveTable] = useState(TABLES[0].name);
  const [data, setData] = useState<TableData | null>(null);
  const [loading, setLoading] = useState(false);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(false);
  const [columnWidths, setColumnWidths] = useState<Record<string, Record<string, number>>>({});

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // CRUD modal (questions only)
  const [modal, setModal] = useState<{ mode: "add" | "edit"; row?: Row } | null>(null);
  const [modalTab, setModalTab] = useState<"single" | "csv">("single");
  const [form, setForm] = useState<QuestionForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // CSV bulk upload state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvResult, setCsvResult] = useState<{ inserted: number; filename: string } | null>(null);
  const [csvDragOver, setCsvDragOver] = useState(false);

  // Action state
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async (table: string) => {
    setLoading(true);
    setData(null);
    setSortCol(null);
    setSelectedIds(new Set());
    setActionError("");
    try {
      const d = await api.getDbTable(table);
      setData(d);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(activeTable); }, [activeTable, load]);

  function toggleSort(col: string) {
    if (sortCol === col) setSortAsc((a) => !a);
    else { setSortCol(col); setSortAsc(false); }
  }

  function getColumnWidth(col: string) {
    return columnWidths[activeTable]?.[col] ?? defaultColumnWidth(col);
  }

  function startColumnResize(event: React.MouseEvent, col: string) {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = getColumnWidth(col);

    const onMove = (moveEvent: MouseEvent) => {
      const width = Math.max(80, Math.min(900, startWidth + moveEvent.clientX - startX));
      setColumnWidths((current) => ({
        ...current,
        [activeTable]: {
          ...current[activeTable],
          [col]: width,
        },
      }));
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function resetColumnWidth(event: React.MouseEvent, col: string) {
    event.preventDefault();
    event.stopPropagation();
    setColumnWidths((current) => {
      const tableWidths = { ...current[activeTable] };
      delete tableWidths[col];
      return { ...current, [activeTable]: tableWidths };
    });
  }

  const rows = data
    ? [...data.rows].sort((a, b) => {
        if (!sortCol) return 0;
        const av = a[sortCol] ?? "";
        const bv = b[sortCol] ?? "";
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortAsc ? cmp : -cmp;
      })
    : [];

  // ── Selection ────────────────────────────────────────────────────────────────
  const allSelected = rows.length > 0 && selectedIds.size === rows.length;
  const someSelected = selectedIds.size > 0;

  function toggleAll() {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(rows.map((r) => r.id as number)));
  }

  function toggleRow(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // ── CSV Export ───────────────────────────────────────────────────────────────
  function exportCSV(exportRows: Row[]) {
    if (!data || exportRows.length === 0) return;
    const escape = (v: unknown) => {
      if (v === null || v === undefined) return "";
      const s = String(v);
      return s.includes(",") || s.includes('"') || s.includes("\n")
        ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = data.columns.join(",");
    const body = exportRows.map((row) => data.columns.map((c) => escape(row[c])).join(","));
    const csv = [header, ...body].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeTable}${someSelected ? "_selected" : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Delete ───────────────────────────────────────────────────────────────────
  async function deleteRows(ids: number[]) {
    if (ids.length === 0) return;
    setDeleting(true);
    setActionError("");
    try {
      await api.batchDeleteRows(activeTable, ids);
      setSelectedIds((prev) => { const n = new Set(prev); ids.forEach((id) => n.delete(id)); return n; });
      await load(activeTable);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleting(false);
    }
  }

  // ── Modal ────────────────────────────────────────────────────────────────────
  function openAdd() {
    setForm(EMPTY_FORM);
    setModal({ mode: "add" });
    setModalTab("single");
    setCsvFile(null);
    setCsvResult(null);
    setActionError("");
  }

  async function handleCsvUpload() {
    if (!csvFile) return;
    setCsvUploading(true);
    setActionError("");
    try {
      const result = await api.uploadQuestions(csvFile);
      setCsvResult(result);
      await load(activeTable);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setCsvUploading(false);
    }
  }

  function openEdit(row: Row) {
    setForm({
      topic: String(row.topic ?? ""),
      question: String(row.question ?? ""),
      difficulty: String(row.difficulty ?? "Medium"),
      company: String(row.company ?? ""),
      category: String(row.category ?? ""),
      expected_keywords: String(row.expected_keywords ?? ""),
    });
    setModal({ mode: "edit", row });
    setActionError("");
  }

  async function handleSave() {
    if (!modal) return;
    setSaving(true);
    setActionError("");
    try {
      const payload = {
        topic: form.topic.trim(),
        question: form.question.trim(),
        difficulty: form.difficulty,
        company: form.company.trim() || undefined,
        category: form.category.trim() || undefined,
        expected_keywords: form.expected_keywords.trim() || undefined,
      };
      if (modal.mode === "add") {
        await api.createQuestion(payload);
      } else if (modal.row) {
        await api.updateQuestion(modal.row.id as number, payload);
      }
      setModal(null);
      await load(activeTable);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  // ── Cell formatting ──────────────────────────────────────────────────────────
  function formatCell(col: string, val: unknown): { text: string; cls: string } {
    if (val === null || val === undefined) return { text: "—", cls: "text-text-muted" };
    if (typeof val === "string" && val.length > 120)
      return { text: val.slice(0, 120) + "…", cls: "text-text-primary" };
    if (SCORE_COLS.has(col) && typeof val === "number") {
      const cls = val >= 80 ? "text-status-ok font-semibold" : val >= 60 ? "text-status-warn font-semibold" : "text-status-error font-semibold";
      return { text: val.toFixed(1), cls };
    }
    if (col === "status") {
      const cls = val === "completed" ? "text-status-ok" : val === "active" ? "text-accent" : "text-text-muted";
      return { text: String(val), cls };
    }
    if (col === "difficulty") {
      const cls = val === "Hard" ? "text-status-error" : val === "Medium" ? "text-status-warn" : "text-status-ok";
      return { text: String(val), cls };
    }
    return { text: String(val), cls: "text-text-primary" };
  }

  const active = TABLES.find((t) => t.name === activeTable)!;
  const isQuestions = activeTable === "questions";

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Database" },
        ]}
      />
      <main className="app-page flex min-h-screen flex-col bg-surface-0 text-text-primary">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border-subtle bg-surface-1 px-4 py-4 sm:px-6">
        <Database size={18} className="text-accent" />
        <h1 className="app-page-title">Question Bank</h1>

        <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
          {data && <span className="text-xs text-text-muted">{data.count} rows</span>}

          {/* Add Question (questions table only) */}
          {isQuestions && (
            <button onClick={openAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-bright text-white rounded-lg text-xs font-medium transition-colors">
              <Plus size={13} /> Add Question
            </button>
          )}

          {/* Export CSV */}
          <button
            onClick={() => exportCSV(someSelected ? rows.filter((r) => selectedIds.has(r.id as number)) : rows)}
            disabled={!data || rows.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-2 hover:bg-surface-3 disabled:opacity-40 border border-border-default rounded-lg text-xs text-text-primary transition-colors"
          >
            <Download size={13} />
            {someSelected ? `Export ${selectedIds.size} rows` : "Export CSV"}
          </button>

          {/* Delete selected */}
          {someSelected && (
            <button
              onClick={() => deleteRows([...selectedIds])}
              disabled={deleting}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-status-error/12 hover:bg-status-error/25 disabled:opacity-40 border border-status-error/30 rounded-lg text-xs text-status-error transition-colors"
            >
              <Trash2 size={13} />
              {deleting ? "Deleting…" : `Delete ${selectedIds.size}`}
            </button>
          )}

          <button aria-label="Refresh table" onClick={() => load(activeTable)}
            className="app-control grid min-w-11 place-items-center rounded-lg bg-surface-2 text-text-secondary hover:bg-surface-3">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Error banner */}
      {actionError && (
        <div className="mx-4 mt-2 p-3 bg-status-error/12 border border-status-error/30 rounded-lg text-xs text-status-error flex items-center justify-between">
          {actionError}
          <button onClick={() => setActionError("")}><X size={13} /></button>
        </div>
      )}

      <div className="border-b border-border-subtle p-4 md:hidden">
        <label htmlFor="question-bank-table" className="mb-1 block text-sm font-semibold">Table</label>
        <select id="question-bank-table" value={activeTable}
          onChange={(event) => {
            const table = TABLES.find(({ name }) => name === event.target.value);
            if (table) setActiveTable(table.name);
          }}
          className="app-control w-full rounded-xl border border-border-default bg-surface-1 px-3"
        >
          {TABLES.map(({ name, label }) => <option key={name} value={name}>{label}</option>)}
        </select>
      </div>
      <div className="flex min-w-0 flex-1 overflow-hidden">
        {/* ── Sidebar ── */}
        <div className="hidden w-52 shrink-0 bg-surface-1 md:block border-r border-border-subtle p-3 space-y-1">
          {TABLES.map((t) => (
            <button
              key={t.name}
              onClick={() => setActiveTable(t.name)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                activeTable === t.name
                  ? "bg-accent/30 border border-accent/35 text-accent"
                  : "hover:bg-surface-2 text-text-secondary hover:text-text-primary"
              }`}
            >
              <p className="text-sm font-medium">{t.label}</p>
              <p className="text-xs text-text-muted mt-0.5 leading-tight">{t.desc}</p>
            </button>
          ))}
        </div>

        {/* ── Main ── */}
        <div className="min-w-0 flex-1 overflow-auto" tabIndex={0} role="region" aria-label={active.label + " table"}>
          {loading && (
            <div className="flex items-center justify-center h-48 text-text-muted text-sm">
              Loading {active.label}…
            </div>
          )}

          {!loading && data && data.rows.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 gap-2">
              <Database size={32} className="text-text-muted" />
              <p className="text-text-muted text-sm">
                No rows in <span className="text-text-secondary font-mono">{activeTable}</span> yet
              </p>
              <p className="text-xs text-text-muted">Start a session to populate this table</p>
              {isQuestions && (
                <button onClick={openAdd}
                  className="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-bright rounded-lg text-xs text-white">
                  <Plus size={12} /> Add first question
                </button>
              )}
            </div>
          )}

          {!loading && data && data.rows.length > 0 && (
            <table
              className="min-w-full table-fixed text-xs border-collapse"
              style={{
                width: data.columns.reduce((total, col) => total + getColumnWidth(col), 112),
              }}
            >
              <colgroup>
                <col style={{ width: 32 }} />
                {data.columns.map((col) => (
                  <col key={col} style={{ width: getColumnWidth(col) }} />
                ))}
                <col style={{ width: 80 }} />
              </colgroup>
              <thead className="sticky top-0 bg-surface-1 z-10">
                <tr>
                  {/* Select-all checkbox */}
                  <th className="px-3 py-3 border-b border-border-subtle w-8">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="rounded border-border-strong accent-blue-500 cursor-pointer"
                    />
                  </th>
                  {data.columns.map((col) => (
                    <th
                      key={col}
                      onClick={() => toggleSort(col)}
                      className="relative text-left px-4 py-3 text-text-secondary text-xs font-semibold uppercase tracking-wider border-b border-border-subtle cursor-pointer hover:text-text-primary whitespace-nowrap select-none"
                    >
                      <span className="flex items-center gap-1">
                        {col.replace(/_/g, " ")}
                        {sortCol === col
                          ? sortAsc
                            ? <ChevronUp size={11} className="text-accent" />
                            : <ChevronDown size={11} className="text-accent" />
                          : <ChevronDown size={11} className="opacity-0" />
                        }
                      </span>
                      <span
                        onMouseDown={(event) => startColumnResize(event, col)}
                        onDoubleClick={(event) => resetColumnWidth(event, col)}
                        className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-accent/70"
                        title="Drag to resize; double-click to reset"
                      />
                    </th>
                  ))}
                  <th className="px-3 py-3 border-b border-border-subtle text-text-muted text-xs font-semibold uppercase tracking-wider w-20 text-left">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const rowId = row.id as number;
                  const selected = selectedIds.has(rowId);
                  return (
                    <tr
                      key={i}
                      className={`border-b border-border-subtle/50 hover:bg-surface-1/60 ${
                        selected ? "bg-accent/30" : i % 2 === 0 ? "" : "bg-surface-1/20"
                      }`}
                    >
                      {/* Row checkbox */}
                      <td className="px-3 py-2.5 w-8">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleRow(rowId)}
                          className="rounded border-border-strong accent-blue-500 cursor-pointer"
                        />
                      </td>
                      {data.columns.map((col) => {
                        const { text, cls } = formatCell(col, row[col]);
                        const wrapQuestion = isQuestions && col === "question";
                        const isMono = col === "id" || col.endsWith("_id");
                        return (
                          <td
                            key={col}
                            className={`px-4 py-2.5 ${isMono ? "font-mono text-[11px]" : "text-[13px]"} ${cls} ${
                              wrapQuestion
                                ? "whitespace-normal break-words leading-relaxed"
                                : "overflow-hidden text-ellipsis whitespace-nowrap"
                            }`}
                            title={String(row[col] ?? "")}
                          >
                            {wrapQuestion ? String(row[col] ?? "—") : text}
                          </td>
                        );
                      })}
                      {/* Actions */}
                      <td className="px-3 py-2.5 w-20">
                        <div className="flex items-center gap-0.5">
                          {isQuestions && (
                            <button
                              onClick={() => openEdit(row)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-accent/20 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => deleteRows([rowId])}
                            disabled={deleting}
                            className="p-1.5 rounded-lg text-text-muted hover:text-status-error hover:bg-status-error/12 disabled:opacity-40 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Add / Edit Modal (questions only) ── */}
      {modal && (
        <AppDialog titleId="question-form-title" onClose={() => setModal(null)}>

            {/* Modal header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h2 id="question-form-title" className="text-xl font-semibold">
                {modal.mode === "edit" ? "Edit Question" : "Add Question"}
              </h2>
              <button aria-label="Close question editor" onClick={() => setModal(null)} className="app-control grid min-w-11 place-items-center text-text-muted hover:text-text-primary">
                <X size={18} />
              </button>
            </div>

            {/* Tabs — only in add mode */}
            {modal.mode === "add" && (
              <div className="flex gap-1 px-6 pb-4">
                <button
                  onClick={() => { setModalTab("single"); setActionError(""); setCsvResult(null); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    modalTab === "single"
                      ? "bg-accent/30 border border-accent/35 text-accent"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <Plus size={13} /> Single
                </button>
                <button
                  onClick={() => { setModalTab("csv"); setActionError(""); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    modalTab === "csv"
                      ? "bg-accent/30 border border-accent/35 text-accent"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  <Upload size={13} /> Bulk CSV
                </button>
              </div>
            )}

            <div className="px-6 pb-6">

              {/* ── Single question form ── */}
              {(modal.mode === "edit" || modalTab === "single") && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-text-secondary mb-1.5 block">Topic *</label>
                    <input
                      value={form.topic}
                      onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
                      placeholder="e.g. System Design"
                      className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/40"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary mb-1.5 block">Question *</label>
                    <textarea
                      value={form.question}
                      onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
                      placeholder="Enter the interview question…"
                      rows={3}
                      className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/40 resize-none"
                    />
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-text-secondary mb-1.5 block">Difficulty</label>
                      <select
                        value={form.difficulty}
                        onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}
                        className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm"
                      >
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                      </select>
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-text-secondary mb-1.5 block">Company</label>
                      <input
                        value={form.company}
                        onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                        placeholder="e.g. Google"
                        className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/40"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary mb-1.5 block">Category</label>
                    <input
                      value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      placeholder="e.g. Algorithms"
                      className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/40"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary mb-1.5 block">Expected Keywords</label>
                    <input
                      value={form.expected_keywords}
                      onChange={(e) => setForm((f) => ({ ...f, expected_keywords: e.target.value }))}
                      placeholder="e.g. consistency, CAP theorem, replication"
                      className="w-full bg-surface-2 border border-border-default rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/40"
                    />
                  </div>

                  {actionError && <p className="text-xs text-status-error">{actionError}</p>}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={() => setModal(null)}
                      className="flex-1 py-2.5 bg-surface-2 hover:bg-surface-3 rounded-xl text-sm text-text-primary border border-border-default"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving || !form.topic.trim() || !form.question.trim()}
                      className="flex-1 py-2.5 bg-accent hover:bg-accent-bright disabled:opacity-40 rounded-xl text-sm text-white font-medium flex items-center justify-center gap-2 transition-colors"
                    >
                      {saving
                        ? <><Save size={14} className="animate-pulse" /> Saving…</>
                        : <><Check size={14} /> {modal.mode === "add" ? "Add Question" : "Save Changes"}</>
                      }
                    </button>
                  </div>
                </div>
              )}

              {/* ── Bulk CSV upload ── */}
              {modal.mode === "add" && modalTab === "csv" && (
                <div className="space-y-4">

                  {csvResult ? (
                    /* Success state */
                    <div className="flex flex-col items-center gap-3 py-6 text-center">
                      <CheckCircle2 size={36} className="text-status-ok" />
                      <p className="text-base font-semibold text-status-ok">
                        {csvResult.inserted} question{csvResult.inserted !== 1 ? "s" : ""} imported
                      </p>
                      <p className="text-xs text-text-muted">{csvResult.filename}</p>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => { setCsvFile(null); setCsvResult(null); setActionError(""); }}
                          className="px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-border-default rounded-xl text-sm text-text-primary"
                        >
                          Upload another
                        </button>
                        <button
                          onClick={() => setModal(null)}
                          className="px-4 py-2 bg-accent hover:bg-accent-bright rounded-xl text-sm text-white font-medium"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Drop zone */}
                      <div
                        onDragOver={(e) => { e.preventDefault(); setCsvDragOver(true); }}
                        onDragLeave={() => setCsvDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setCsvDragOver(false);
                          const f = e.dataTransfer.files[0];
                          if (f) { setCsvFile(f); setCsvResult(null); setActionError(""); }
                        }}
                        onClick={() => document.getElementById("csv-file-input")?.click()}
                        className={`relative flex flex-col items-center gap-2 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                          csvDragOver
                            ? "border-accent/50 bg-accent/20"
                            : csvFile
                            ? "border-status-ok/35 bg-status-ok/10"
                            : "border-border-default hover:border-accent/40 hover:bg-accent/10"
                        }`}
                      >
                        <input
                          id="csv-file-input"
                          type="file"
                          accept=".csv"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) { setCsvFile(f); setCsvResult(null); setActionError(""); }
                            e.target.value = "";
                          }}
                        />
                        {csvFile ? (
                          <>
                            <FileText size={28} className="text-status-ok" />
                            <p className="text-sm font-medium text-status-ok">{csvFile.name}</p>
                            <p className="text-xs text-text-muted">{(csvFile.size / 1024).toFixed(1)} KB · click to change</p>
                          </>
                        ) : (
                          <>
                            <Upload size={28} className="text-text-muted" />
                            <p className="text-sm text-text-secondary">Drop a CSV file here, or click to browse</p>
                            <p className="text-xs text-text-muted">Only .csv files are supported</p>
                          </>
                        )}
                      </div>

                      {/* Column reference */}
                      <div className="bg-surface-2/60 rounded-xl p-4 border border-border-default/50">
                        <p className="text-xs font-semibold text-text-secondary mb-3 uppercase tracking-wide">
                          Expected CSV columns
                        </p>
                        <div className="space-y-2">
                          {[
                            { name: "topic",             required: true,  note: "The subject area, e.g. System Design" },
                            { name: "question",          required: true,  note: "The full interview question text" },
                            { name: "difficulty",        required: false, note: "Easy / Medium / Hard — defaults to Medium" },
                            { name: "company",           required: false, note: "e.g. Google, Meta" },
                            { name: "category",          required: false, note: "e.g. Algorithms, Behavioral" },
                            { name: "expected_keywords", required: false, note: "Comma-separated hint keywords" },
                          ].map((col) => (
                            <div key={col.name} className="flex items-start gap-2.5">
                              <code className={`shrink-0 text-xs px-2 py-0.5 rounded font-mono ${
                                col.required
                                  ? "bg-accent/50 text-accent border border-accent/25"
                                  : "bg-surface-3/60 text-text-secondary border border-border-strong/40"
                              }`}>
                                {col.name}
                              </code>
                              <span className="text-xs text-text-muted leading-tight mt-0.5">
                                {col.required && <span className="text-accent font-medium mr-1">required ·</span>}
                                {col.note}
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-text-muted mt-3 border-t border-border-default pt-3">
                          Column names are case-insensitive. Extra columns are ignored. Rows missing topic or question are skipped automatically.
                        </p>
                      </div>

                      {actionError && <p className="text-xs text-status-error">{actionError}</p>}

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setModal(null)}
                          className="flex-1 py-2.5 bg-surface-2 hover:bg-surface-3 rounded-xl text-sm text-text-primary border border-border-default"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleCsvUpload}
                          disabled={!csvFile || csvUploading}
                          className="flex-1 py-2.5 bg-accent hover:bg-accent-bright disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-sm text-white font-medium flex items-center justify-center gap-2 transition-colors"
                        >
                          {csvUploading
                            ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Uploading…</>
                            : <><Upload size={14} /> Import CSV</>
                          }
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

            </div>
        </AppDialog>
      )}
    </main>
    </>
  );
}

