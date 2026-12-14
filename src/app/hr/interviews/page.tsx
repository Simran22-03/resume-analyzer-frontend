"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  CalendarDays,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Eye,
  Plus,
  MapPin,
  Sparkles,
  Mail,
  RefreshCw,
  X,
  Trash2,
  Save,
  Send,
  Video,
} from "lucide-react";
import {
  hrInterviewApi,
  type HRInterview,
  type CandidateApplication,
  type HRInterviewDecision,
  type HRInterviewStatus,
  type HRInterviewType,
  type HRInterviewMode,
} from "@/lib/hrInterviewApi";

const statusLabels: Record<HRInterviewStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
  no_show: "No show",
};

const statusStyles: Record<HRInterviewStatus, string> = {
  scheduled: "bg-blue-50 text-blue-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-600",
  rescheduled: "bg-amber-50 text-amber-700",
  no_show: "bg-gray-100 text-gray-600",
};

const initialForm = {
  application: "",
  round_number: "1",
  round_title: "Round 1",
  interview_type: "technical" as HRInterviewType,
  mode: "online" as HRInterviewMode,
  scheduled_at: "",
  duration_minutes: "45",
  interviewer_name: "",
  interviewer_email: "",
  meeting_url: "",
  location: "",
  instructions: "",
};

const initialEvaluation = {
  technical_score: 0,
  communication_score: 0,
  problem_solving_score: 0,
  role_fit_score: 0,
  strengths: "",
  improvement_areas: "",
  interviewer_feedback: "",
  private_notes: "",
};

type TabName = "overview" | "questions" | "evaluation";

function getErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { detail?: string; message?: string } };
    message?: string;
  };
  return (
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

function formatDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function formatDateTime(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function InterviewActivityPage() {
  const [interviews, setInterviews] = useState<HRInterview[]>([]);
  const [candidates, setCandidates] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ...initialForm });
  const [selected, setSelected] = useState<HRInterview | null>(null);
  const [activeTab, setActiveTab] = useState<TabName>("overview");

  const [questionCount, setQuestionCount] = useState("10");
  const [newQuestion, setNewQuestion] = useState("");
  const [evaluation, setEvaluation] = useState({ ...initialEvaluation });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [interviewRecords, candidateRecords] = await Promise.all([
        hrInterviewApi.list(),
        hrInterviewApi.candidates(),
      ]);
      setInterviews(interviewRecords);
      setCandidates(candidateRecords);
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to load interview data. Check your login and API configuration.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredInterviews = useMemo(() => {
    const query = search.trim().toLowerCase();

    return interviews.filter((interview) => {
      const searchableValues = [
        interview.candidate?.candidate_name,
        interview.candidate?.candidate_email,
        interview.candidate?.job_title,
      ];
      const matchesSearch =
        !query ||
        searchableValues.some((value) =>
          (value || "").toLowerCase().includes(query),
        );
      const matchesStatus =
        statusFilter === "all" || interview.status === statusFilter;
      const matchesType =
        typeFilter === "all" || interview.interview_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [interviews, search, statusFilter, typeFilter]);

  const counts = {
    total: interviews.length,
    scheduled: interviews.filter((item) => item.status === "scheduled").length,
    completed: interviews.filter((item) => item.status === "completed").length,
    cancelled: interviews.filter((item) => item.status === "cancelled").length,
  };

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };

  const createInterview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (!form.scheduled_at) {
        throw new Error("Please select an interview date and time.");
      }

      const payload = {
        application: Number(form.application),
        round_number: Number(form.round_number),
        round_title: form.round_title.trim(),
        interview_type: form.interview_type,
        mode: form.mode,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        duration_minutes: Number(form.duration_minutes),
        interviewer_name: form.interviewer_name.trim(),
        interviewer_email: form.interviewer_email.trim(),
        meeting_url: form.mode === "online" ? form.meeting_url.trim() : "",
        location: form.mode === "offline" ? form.location.trim() : "",
        instructions: form.instructions.trim(),
      };

      const created = await hrInterviewApi.create(payload);
      setInterviews((previous) => [created, ...previous]);
      setShowCreate(false);
      setForm({ ...initialForm });
      showNotice("Interview scheduled successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not schedule the interview."));
    } finally {
      setSaving(false);
    }
  };

  const openInterview = (interview: HRInterview) => {
    setSelected(interview);
    setActiveTab("overview");
    const saved = interview.evaluation;
    setEvaluation({
      technical_score: saved?.technical_score ?? 0,
      communication_score: saved?.communication_score ?? 0,
      problem_solving_score: saved?.problem_solving_score ?? 0,
      role_fit_score: saved?.role_fit_score ?? 0,
      strengths: saved?.strengths ?? "",
      improvement_areas: saved?.improvement_areas ?? "",
      interviewer_feedback: saved?.interviewer_feedback ?? "",
      private_notes: saved?.private_notes ?? "",
    });
    setError("");
  };

  const refreshSelected = async (interviewId: number) => {
    const records = await hrInterviewApi.list();
    setInterviews(records);
    const refreshed = records.find((item) => item.id === interviewId);
    if (refreshed) setSelected(refreshed);
  };

  const runSelectedAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    if (!selected) return;

    setSaving(true);
    setError("");
    try {
      await action();
      await refreshSelected(selected.id);
      showNotice(successMessage);
    } catch (err) {
      setError(getErrorMessage(err, "The requested action failed."));
    } finally {
      setSaving(false);
    }
  };

  const generateQuestions = () =>
    runSelectedAction(
      () => hrInterviewApi.generate(selected!.id, Number(questionCount)),
      "AI questions generated successfully.",
    );

  const addQuestion = async () => {
    if (!selected || !newQuestion.trim()) return;
    await runSelectedAction(
      () =>
        hrInterviewApi.addQuestion(selected.id, {
          question_text: newQuestion.trim(),
          category: "HR added",
          sort_order: (selected.questions?.length || 0) + 1,
        }),
      "Question added successfully.",
    );
    setNewQuestion("");
  };

  const deleteQuestion = (questionId: number) =>
    runSelectedAction(
      () => hrInterviewApi.deleteQuestion(selected!.id, questionId),
      "Question deleted.",
    );

  const saveEvaluation = () =>
    runSelectedAction(
      () => hrInterviewApi.saveEvaluation(selected!.id, evaluation),
      "Evaluation saved successfully.",
    );

  const updateDecision = (decision: HRInterviewDecision) =>
    runSelectedAction(
      () => hrInterviewApi.decision(selected!.id, decision),
      "Candidate decision updated.",
    );

  const sendEmail = (reminder = false) =>
    runSelectedAction(
      () => hrInterviewApi.sendEmail(selected!.id, reminder),
      reminder ? "Reminder sent successfully." : "Invitation sent successfully.",
    );

  const deleteInterview = async () => {
    if (!selected) return;
    const confirmed = window.confirm(
      "Delete this interview and its associated questions and evaluation?",
    );
    if (!confirmed) return;

    const interviewId = selected.id;
    setSaving(true);
    setError("");
    try {
      await hrInterviewApi.remove(interviewId);
      setInterviews((previous) =>
        previous.filter((item) => item.id !== interviewId),
      );
      setSelected(null);
      showNotice("Interview deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete this interview."));
    } finally {
      setSaving(false);
    }
  };

  const summaryItems = [
    {
      label: "Total Interviews",
      value: counts.total,
      icon: Users,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      label: "Scheduled",
      value: counts.scheduled,
      icon: CalendarDays,
      color: "text-indigo-600",
      background: "bg-indigo-50",
    },
    {
      label: "Completed",
      value: counts.completed,
      icon: CheckCircle2,
      color: "text-green-600",
      background: "bg-green-50",
    },
    {
      label: "Cancelled",
      value: counts.cancelled,
      icon: XCircle,
      color: "text-red-600",
      background: "bg-red-50",
    },
  ];

  return (
    <main className="w-full min-w-0 space-y-4 px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold text-[#284365]">
            Interview Activity
          </h1>
          <p className="mt-1 text-[10px] text-[#91a0b3]">
            Schedule, manage, and evaluate candidate interviews.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md border border-[#e3eaf3] bg-white px-3 py-2 text-[10px] text-[#71839b] disabled:opacity-50"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-2 rounded-md bg-[#2860df] px-3 py-2 text-[10px] font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={14} /> Schedule Interview
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid w-full grid-cols-2 gap-3 xl:grid-cols-4">
        {summaryItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              <div className={`shrink-0 rounded-lg p-2 ${item.background}`}>
                <Icon size={19} className={item.color} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-gray-500">{item.label}</p>
                <p className="text-xl font-semibold text-gray-900">
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <section className="w-full min-w-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
        <div className="flex min-w-0 flex-col gap-3 border-b border-gray-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Interview Records
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              All interview rounds linked to your job applications.
            </p>
          </div>
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search candidate or job..."
                className="h-9 w-full rounded-md border border-gray-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-9 rounded-md border border-gray-200 bg-white px-3 text-xs"
            >
              <option value="all">All statuses</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="h-9 rounded-md border border-gray-200 bg-white px-3 text-xs"
            >
              <option value="all">All types</option>
              <option value="technical">Technical</option>
              <option value="hr">HR</option>
              <option value="mixed">Mixed</option>
              <option value="managerial">Managerial</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">
            Loading interview records...
          </div>
        ) : filteredInterviews.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-[10px] font-medium text-gray-500">
                  {[
                    "Candidate",
                    "Job Role",
                    "Round",
                    "Interview Date",
                    "Type",
                    "Status",
                    "Action",
                  ].map((heading) => (
                    <th key={heading} className="px-4 py-3">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInterviews.map((interview) => (
                  <tr
                    key={interview.id}
                    className="text-xs hover:bg-gray-50/70"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {interview.candidate?.candidate_name || "Unknown candidate"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-gray-500">
                        {interview.candidate?.candidate_email || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {interview.candidate?.job_title || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {interview.round_title}
                    </td>
                    <td className="px-4 py-3">
                      <p>{formatDate(interview.scheduled_at)}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">
                        {new Date(interview.scheduled_at).toLocaleTimeString(
                          [],
                          { hour: "2-digit", minute: "2-digit" },
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-gray-700">
                      {interview.interview_type}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${statusStyles[interview.status]}`}
                      >
                        {statusLabels[interview.status] || interview.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openInterview(interview)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-[10px] font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <Eye size={13} /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <div className="mb-3 rounded-full bg-blue-50 p-3">
              <ClipboardList size={22} className="text-blue-600" />
            </div>
            <h3 className="text-sm font-semibold text-gray-800">
              {interviews.length ? "No interviews found" : "No interview activity yet"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-gray-500">
              {interviews.length
                ? "Try changing your search or filters."
                : "Schedule your first interview to begin managing candidate rounds."}
            </p>
          </div>
        )}

        <div className="border-t border-gray-100 px-4 py-3">
          <p className="text-[10px] text-gray-500">
            Showing {filteredInterviews.length} of {interviews.length} interviews
          </p>
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-lg border border-[#e3eaf3] bg-white p-4">
        <div className="rounded-md bg-[#f0f5fc] p-2 text-[#6684ad]">
          <Sparkles size={16} />
        </div>
        <div>
          <h3 className="text-xs font-semibold text-[#284365]">
            AI-assisted Interview Management
          </h3>
          <p className="mt-1 text-[10px] leading-5 text-[#91a0b3]">
            Generate role-specific questions with Groq, then review and edit
            them before the interview. Final scoring and hiring decisions remain
            under HR control.
          </p>
        </div>
      </section>

      {showCreate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={createInterview}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
          >
            <div className="sticky top-0 flex items-center justify-between border-b bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Schedule Interview
                </h2>
                <p className="text-xs text-gray-500">
                  Create an interview round for an existing applicant.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close scheduling form"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
              <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                Candidate / Job application
                <select
                  required
                  value={form.application}
                  onChange={(event) =>
                    setForm({ ...form, application: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                >
                  <option value="">Select candidate</option>
                  {candidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.candidate_name} — {candidate.job_title} (
                      {candidate.candidate_email})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium">
                Round number
                <input
                  required
                  type="number"
                  min="1"
                  max="20"
                  value={form.round_number}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      round_number: event.target.value,
                      round_title: `Round ${event.target.value}`,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              <label className="text-xs font-medium">
                Round title
                <input
                  required
                  value={form.round_title}
                  onChange={(event) =>
                    setForm({ ...form, round_title: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              <label className="text-xs font-medium">
                Interview type
                <select
                  value={form.interview_type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      interview_type: event.target.value as HRInterviewType,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                >
                  <option value="technical">Technical</option>
                  <option value="hr">HR</option>
                  <option value="mixed">Mixed</option>
                  <option value="managerial">Managerial</option>
                </select>
              </label>

              <label className="text-xs font-medium">
                Interview mode
                <select
                  value={form.mode}
                  onChange={(event) =>
                    setForm({ ...form, mode: event.target.value as HRInterviewMode })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                >
                  <option value="online">External video call</option>
                  <option value="offline">In person</option>
                </select>
              </label>

              <label className="text-xs font-medium">
                Date and time
                <input
                  required
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={(event) =>
                    setForm({ ...form, scheduled_at: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              <label className="text-xs font-medium">
                Duration (minutes)
                <input
                  required
                  type="number"
                  min="5"
                  max="480"
                  value={form.duration_minutes}
                  onChange={(event) =>
                    setForm({ ...form, duration_minutes: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              <label className="text-xs font-medium">
                Interviewer name
                <input
                  required
                  value={form.interviewer_name}
                  onChange={(event) =>
                    setForm({ ...form, interviewer_name: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              <label className="text-xs font-medium">
                Interviewer email
                <input
                  type="email"
                  value={form.interviewer_email}
                  onChange={(event) =>
                    setForm({ ...form, interviewer_email: event.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                />
              </label>

              {form.mode === "online" ? (
                <label className="text-xs font-medium sm:col-span-2">
                  External meeting URL
                  <input
                    required
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={form.meeting_url}
                    onChange={(event) =>
                      setForm({ ...form, meeting_url: event.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                  />
                </label>
              ) : (
                <label className="text-xs font-medium sm:col-span-2">
                  Interview location
                  <input
                    required
                    value={form.location}
                    onChange={(event) =>
                      setForm({ ...form, location: event.target.value })
                    }
                    className="mt-1 h-10 w-full rounded-md border px-3 text-xs"
                  />
                </label>
              )}

              <label className="text-xs font-medium sm:col-span-2">
                Candidate instructions
                <textarea
                  rows={3}
                  value={form.instructions}
                  onChange={(event) =>
                    setForm({ ...form, instructions: event.target.value })
                  }
                  className="mt-1 w-full rounded-md border p-3 text-xs"
                  placeholder="Documents to bring, preparation instructions, etc."
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t px-5 py-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || candidates.length === 0}
                className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
              >
                {saving ? "Scheduling..." : "Schedule Interview"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-3">
          <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Interview Details
                </h2>
                <p className="text-xs text-gray-500">
                  {selected.candidate?.candidate_name} · {selected.candidate?.job_title} · {selected.round_title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close interview details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-1 border-b px-5">
              {(["overview", "questions", "evaluation"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`border-b-2 px-3 py-3 text-xs capitalize ${activeTab === tab ? "border-blue-600 font-semibold text-blue-700" : "border-transparent text-gray-500"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-gray-500">Candidate</p>
                    <p className="mt-1 font-semibold">
                      {selected.candidate?.candidate_name}
                    </p>
                    <p className="text-gray-500">
                      {selected.candidate?.candidate_email}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Date & time</p>
                    <p className="mt-1 font-semibold">
                      {formatDateTime(selected.scheduled_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Interviewer</p>
                    <p className="mt-1 font-semibold">
                      {selected.interviewer_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Mode</p>
                    <p className="mt-1 font-semibold">
                      {selected.mode === "online" ? "External video call" : "In person"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Status</p>
                    <p className="mt-1 font-semibold">
                      {statusLabels[selected.status] || selected.status}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Decision</p>
                    <p className="mt-1 font-semibold capitalize">
                      {selected.decision.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border p-3 text-xs">
                  {selected.mode === "online" ? (
                    <a
                      className="break-all text-blue-600 underline"
                      href={selected.meeting_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Video size={13} className="mr-1 inline" />
                      {selected.meeting_url}
                    </a>
                  ) : (
                    <p>
                      <MapPin size={13} className="mr-1 inline" />
                      {selected.location}
                    </p>
                  )}
                  <p className="mt-2 text-gray-500">
                    Duration: {selected.duration_minutes} minutes
                  </p>
                  {selected.instructions && (
                    <p className="mt-2 text-gray-600">{selected.instructions}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => sendEmail(false)}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs text-white disabled:opacity-50"
                  >
                    <Send size={13} /> Send invitation
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => sendEmail(true)}
                    className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs disabled:opacity-50"
                  >
                    <Mail size={13} /> Send reminder
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={deleteInterview}
                    className="inline-flex items-center gap-2 rounded-md border border-red-200 px-3 py-2 text-xs text-red-600 disabled:opacity-50"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>

                <div className="border-t pt-4">
                  <p className="mb-2 text-xs font-semibold">Candidate decision</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { value: "next_round", label: "Move to next round" },
                        { value: "selected", label: "Select" },
                        { value: "rejected", label: "Reject" },
                        { value: "on_hold", label: "On hold" },
                      ] as { value: HRInterviewDecision; label: string }[]
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        disabled={saving}
                        onClick={() => updateDecision(option.value)}
                        className={`rounded-md border px-3 py-2 text-xs hover:bg-gray-50 disabled:opacity-50 ${selected.decision === option.value ? "border-blue-500 bg-blue-50 text-blue-700" : ""}`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "questions" && (
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs">
                    Questions to generate
                    <select
                      value={questionCount}
                      onChange={(event) => setQuestionCount(event.target.value)}
                      className="ml-2 h-8 rounded border px-2"
                    >
                      <option value="5">5</option>
                      <option value="10">10</option>
                      <option value="15">15</option>
                      <option value="20">20</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void generateQuestions()}
                    className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs text-white disabled:opacity-50"
                  >
                    <Sparkles size={13} /> Generate with Groq
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    value={newQuestion}
                    onChange={(event) => setNewQuestion(event.target.value)}
                    placeholder="Add your own interview question"
                    className="h-9 min-w-0 flex-1 rounded-md border px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void addQuestion()}
                    disabled={saving || !newQuestion.trim()}
                    className="rounded-md border px-3 text-xs disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>

                {selected.questions?.length ? (
                  selected.questions.map((question, index) => (
                    <div
                      key={question.id}
                      className="flex items-start justify-between gap-3 rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-gray-700">
                          Q{index + 1}. {question.question_text}
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {question.category} · {question.source === "ai" ? "AI generated" : "Added by HR"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => deleteQuestion(question.id)}
                        aria-label="Delete question"
                        className="text-gray-400 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-center text-xs text-gray-500">
                    No questions yet. Generate questions or add your own.
                  </p>
                )}
              </div>
            )}

            {activeTab === "evaluation" && (
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(
                    [
                      ["technical_score", "Technical"],
                      ["communication_score", "Communication"],
                      ["problem_solving_score", "Problem solving"],
                      ["role_fit_score", "Role fit"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="text-xs font-medium">
                      {label} / 10
                      <input
                        type="number"
                        min="0"
                        max="10"
                        value={evaluation[key]}
                        onChange={(event) =>
                          setEvaluation((previous) => ({
                            ...previous,
                            [key]: Math.max(
                              0,
                              Math.min(10, Number(event.target.value)),
                            ),
                          }))
                        }
                        className="mt-1 h-9 w-full rounded-md border px-3"
                      />
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  Overall score is calculated automatically by the backend from
                  the four criteria.
                </p>

                {(
                  [
                    ["strengths", "Strengths"],
                    ["improvement_areas", "Improvement areas"],
                    ["interviewer_feedback", "Interviewer feedback"],
                    ["private_notes", "Internal notes (HR only)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-xs font-medium">
                    {label}
                    <textarea
                      rows={3}
                      value={evaluation[key]}
                      onChange={(event) =>
                        setEvaluation((previous) => ({
                          ...previous,
                          [key]: event.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-md border p-3 text-xs"
                    />
                  </label>
                ))}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveEvaluation()}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
                >
                  <Save size={13} /> Save evaluation
                </button>
              </div>
            )}

            <div className="flex justify-end border-t px-5 py-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md border px-4 py-2 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
