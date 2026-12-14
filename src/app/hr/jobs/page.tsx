"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import {
  Plus,
  Search,
  RefreshCw,
  BriefcaseBusiness,
  MapPin,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  Save,
  Send,
} from "lucide-react";

interface Job {
  id: number;
  title: string;
  department: string;
  location: string;
  employment_type?: string;
  job_type?: string;
  description: string;
  requirements: string;
  responsibilities?: string;
  experience?: string;
  experience_required?: string;
  salary_min?: string | number | null;
  salary_max?: string | number | null;
  status: "draft" | "published" | "paused" | "closed";
  created_at: string;
}

interface JobForm {
  title: string;
  department: string;
  location: string;
  job_type: string;
  description: string;
  requirements: string;
  responsibilities: string;
  experience_required: string;
  salary_min_lpa: string;
  salary_max_lpa: string;
  status: "draft" | "published";
}

const initialForm: JobForm = {
  title: "",
  department: "",
  location: "",
  job_type: "full_time",
  description: "",
  requirements: "",
  responsibilities: "",
  experience_required: "",
  salary_min_lpa: "",
  salary_max_lpa: "",
  status: "draft",
};

const statusStyles: Record<string, string> = {
  draft: "bg-gray-100 text-gray-600",
  published: "bg-green-50 text-green-700",
  paused: "bg-amber-50 text-amber-700",
  closed: "bg-red-50 text-red-600",
};

function getJobs(data: any): Job[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function formatDate(value: string) {
  if (!value) return "Recently created";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently created";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatLabel(value?: string | null): string {
  if (typeof value !== "string" || !value.trim()) {
    return "—";
  }

  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function HRJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<number | null>(null);
  const [form, setForm] = useState<JobForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [actionJob, setActionJob] = useState<number | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/recruitment/hr/jobs/");
      setJobs(getJobs(response.data));
    } catch (err: any) {
      console.error("Failed to load HR jobs:", err);

      setError(
        err?.response?.data?.detail ||
          "Unable to load jobs. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const refreshJobs = async () => {
    setRefreshing(true);
    await fetchJobs();
  };

  const openCreateModal = () => {
    setEditingJob(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (job: Job) => {
    setEditingJob(job.id);

    setForm({
      title: job.title || "",
      department: job.department || "",
      location: job.location || "",
      job_type: job.employment_type || job.job_type || "full_time",
      description: job.description || "",
      requirements: job.requirements || "",
      responsibilities: job.responsibilities || "",
      experience_required: job.experience || job.experience_required || "",
      salary_min_lpa:
        job.salary_min !== null && job.salary_min !== undefined && job.salary_min !== ""
          ? (Number(job.salary_min) / 100000).toString()
          : "",
      salary_max_lpa:
        job.salary_max !== null && job.salary_max !== undefined && job.salary_max !== ""
          ? (Number(job.salary_max) / 100000).toString()
          : "",
      status:
        job.status === "published" ? "published" : "draft",
    });

    setModalOpen(true);
  };

  const updateForm = (
    field: keyof JobForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const saveJob = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !form.title.trim() ||
      !form.department.trim() ||
      !form.location.trim() ||
      !form.experience_required.trim() ||
      !form.description.trim()
    ) {
      setError(
        "Please fill in Job Title, Department, Location, Experience Required, and Job Description."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      // Send responsibilities and required skills as separate backend fields.
      // Salary and experience mappings remain unchanged.
      const salaryMinLpa = form.salary_min_lpa.trim()
        ? Number(form.salary_min_lpa)
        : null;
      const salaryMaxLpa = form.salary_max_lpa.trim()
        ? Number(form.salary_max_lpa)
        : null;

      if (
        (salaryMinLpa !== null && (!Number.isFinite(salaryMinLpa) || salaryMinLpa < 0)) ||
        (salaryMaxLpa !== null && (!Number.isFinite(salaryMaxLpa) || salaryMaxLpa < 0))
      ) {
        setError("Enter valid non-negative salary values in LPA.");
        return;
      }

      if (
        salaryMinLpa !== null &&
        salaryMaxLpa !== null &&
        salaryMaxLpa < salaryMinLpa
      ) {
        setError("Maximum salary must be greater than or equal to minimum salary.");
        return;
      }

      const payload = {
        title: form.title.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        employment_type: form.job_type,
        experience: form.experience_required.trim(),
        description: form.description.trim(),
        responsibilities: form.responsibilities.trim(),
        requirements: form.requirements.trim(),
        // The API stores salary as rupees; the form accepts annual LPA.
        salary_min: salaryMinLpa === null ? null : Number((salaryMinLpa * 100000).toFixed(2)),
        salary_max: salaryMaxLpa === null ? null : Number((salaryMaxLpa * 100000).toFixed(2)),
        status: form.status,
      };
      console.log("Creating/updating job with payload:", payload);

      if (editingJob !== null) {
        await api.patch(
          `/recruitment/hr/jobs/${editingJob}/`,
          payload
        );
      } else {
        await api.post(
          "/recruitment/hr/jobs/",
          payload
        );
      }

      setModalOpen(false);
      setForm(initialForm);
      setEditingJob(null);

      await fetchJobs();
    } catch (err: any) {
      console.error(
        "Failed to save job:",
        err?.response?.data || err
      );

      const data = err?.response?.data;
      let message = "Unable to save job. Please check the form and try again.";

      if (typeof data === "string") {
        message = data;
      } else if (data && typeof data === "object") {
        message = Object.entries(data)
          .map(([field, messages]) => {
            const detail = Array.isArray(messages)
              ? messages.join(", ")
              : typeof messages === "string"
                ? messages
                : JSON.stringify(messages);
            return `${field}: ${detail}`;
          })
          .join(" | ") || message;
      }

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const changeJobStatus = async (
    job: Job,
    status: Job["status"]
  ) => {
    try {
      setActionJob(job.id);
      setError("");

      await api.patch(
        `/recruitment/hr/jobs/${job.id}/`,
        { status }
      );

      await fetchJobs();
    } catch (err: any) {
      console.error("Failed to update job status:", err);

      setError(
        err?.response?.data?.detail ||
          "Unable to update job status."
      );
    } finally {
      setActionJob(null);
    }
  };

  const deleteJob = async (job: Job) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.title}"?`
    );

    if (!confirmed) return;

    try {
      setActionJob(job.id);
      setError("");

      await api.delete(
        `/recruitment/hr/jobs/${job.id}/`
      );

      await fetchJobs();
    } catch (err: any) {
      console.error("Failed to delete job:", err);

      setError(
        err?.response?.data?.detail ||
          "Unable to delete this job."
      );
    } finally {
      setActionJob(null);
    }
  };

  const filteredJobs = jobs.filter((job) => {
    const query = search.trim().toLowerCase();

    return (
      String(job.title ?? "").toLowerCase().includes(query) ||
      String(job.department ?? "").toLowerCase().includes(query) ||
      String(job.location ?? "").toLowerCase().includes(query)
    );
  });

  const publishedCount = jobs.filter(
    (job) => job.status === "published"
  ).length;

  const draftCount = jobs.filter(
    (job) => job.status === "draft"
  ).length;

  const pausedCount = jobs.filter(
    (job) => job.status === "paused"
  ).length;

  const closedCount = jobs.filter(
    (job) => job.status === "closed"
  ).length;

  return (
    <div className="min-h-screen w-full min-w-0 bg-[#f7f9fc] text-[#102a56]">
      <main className="w-full min-w-0">

          {/* HEADER */}

          <header className="flex min-h-[70px] items-center justify-between border-b border-[#e3eaf3] bg-white px-6 py-3">

            <div>
              <h1 className="text-[19px] font-bold">
                Job Management
              </h1>

              <p className="mt-1 text-[10px] text-[#71829c]">
                Create, manage and publish job opportunities.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshJobs}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-[#dfe7f1] bg-white px-3 py-2 text-[11px] font-semibold text-[#53657e] hover:bg-[#f7f9fc] disabled:opacity-50"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

          </header>

          <div className="p-6">

            {/* PAGE TITLE */}

            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              <div>
                <h2 className="text-[20px] font-bold">
                  Manage Jobs
                </h2>

                <p className="mt-1 text-[10px] text-[#8190a6]">
                  Manage job openings and control their publishing status.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2463eb] px-4 py-2.5 text-[11px] font-semibold text-white hover:bg-[#1f57d0]"
              >
                <Plus size={15} />
                Create New Job
              </button>

            </div>

            {/* STATISTICS */}

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {[
                {
                  label: "Total Jobs",
                  count: jobs.length,
                  color: "text-[#2463eb]",
                  icon: BriefcaseBusiness,
                },
                {
                  label: "Published",
                  count: publishedCount,
                  color: "text-green-600",
                  icon: Send,
                },
                {
                  label: "Drafts",
                  count: draftCount,
                  color: "text-gray-500",
                  icon: Save,
                },
                {
                  label: "Paused / Closed",
                  count: pausedCount + closedCount,
                  color: "text-amber-600",
                  icon: CalendarDays,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-[#dfe7f1] bg-white p-4 shadow-[0_1px_3px_rgba(20,40,70,0.04)]"
                  >
                    <div>
                      <p className="text-[10px] text-[#8190a6]">
                        {item.label}
                      </p>

                      <p className="mt-1 text-[21px] font-bold">
                        {loading ? "—" : item.count}
                      </p>
                    </div>

                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#edf4ff]">
                      <Icon size={18} className={item.color} />
                    </div>
                  </div>
                );
              })}

            </div>

            {/* ERROR */}

            {error && (
              <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[11px] text-red-700">
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* JOB LIST */}

            <section className="overflow-hidden rounded-xl border border-[#dfe7f1] bg-white shadow-[0_1px_3px_rgba(20,40,70,0.04)]">

              <div className="flex flex-col justify-between gap-3 border-b border-[#e8edf4] px-5 py-4 sm:flex-row sm:items-center">

                <div>
                  <h3 className="text-[13px] font-bold">
                    All Job Openings
                  </h3>

                  <p className="mt-1 text-[9px] text-[#8190a6]">
                    View and manage your recruitment opportunities.
                  </p>
                </div>

                <div className="relative w-full sm:w-[260px]">

                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a0b2]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search jobs..."
                    className="h-9 w-full rounded-lg border border-[#dfe7f1] bg-white pl-9 pr-3 text-[10px] outline-none focus:border-[#2463eb]"
                  />

                </div>

              </div>

              <div className="p-5">

                {loading ? (

                  <div className="py-12 text-center text-[11px] text-[#8190a6]">
                    Loading job openings...
                  </div>

                ) : filteredJobs.length === 0 ? (

                  <div className="py-12 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f3f6fa] text-[#91a0b2]">
                      <BriefcaseBusiness size={23} />
                    </div>

                    <h3 className="mt-3 text-[13px] font-semibold">
                      {search
                        ? "No matching jobs found"
                        : "No jobs created yet"}
                    </h3>

                    <p className="mt-1 text-[10px] text-[#8190a6]">
                      {search
                        ? "Try another search term."
                        : "Create your first job opening to get started."}
                    </p>

                    {!search && (
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2463eb] px-4 py-2.5 text-[10px] font-semibold text-white hover:bg-[#1f57d0]"
                      >
                        <Plus size={13} />
                        Create Job
                      </button>
                    )}

                  </div>

                ) : (

                  <div className="space-y-3">

                    {filteredJobs.map((job) => (

                      <article
                        key={job.id}
                        className="rounded-xl border border-[#e4eaf2] p-4 transition hover:border-[#cbdaf1]"
                      >

                        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">

                          <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-2">

                              <h3 className="text-[13px] font-bold">
                                {job.title}
                              </h3>

                              <span
                                className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${statusStyles[job.status] || statusStyles.draft}`}
                              >
                                {formatLabel(job.status)}
                              </span>

                            </div>

                            <p className="mt-1 text-[10px] text-[#8190a6]">
                              {job.department || "Department not specified"}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-[#8190a6]">

                              <span className="flex items-center gap-1">
                                <MapPin size={12} />
                                {job.location || "Location not specified"}
                              </span>

                              <span className="flex items-center gap-1">
                                <BriefcaseBusiness size={12} />
                                {formatLabel(job.employment_type || job.job_type)}
                              </span>

                              <span className="flex items-center gap-1">
                                <CalendarDays size={12} />
                                {formatDate(job.created_at)}
                              </span>

                            </div>

                            <p className="mt-3 line-clamp-2 max-w-3xl text-[10px] leading-relaxed text-[#65758b]">
                              {job.description}
                            </p>

                            {(job.salary_min !== null && job.salary_min !== undefined) ||
                            (job.salary_max !== null && job.salary_max !== undefined) ? (
                              <p className="mt-2 text-[10px] font-semibold text-[#102a56]">
                                Salary: {job.salary_min != null ? `₹${(Number(job.salary_min) / 100000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} LPA` : "—"}
                                {job.salary_max != null ? ` – ₹${(Number(job.salary_max) / 100000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} LPA` : ""}
                              </p>
                            ) : null}

                          </div>

                          {/* ACTIONS */}

                          <div className="flex flex-wrap items-center gap-2 lg:justify-end">

                            <button
                              type="button"
                              onClick={() => openEditModal(job)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe7f1] px-3 py-2 text-[9px] font-semibold text-[#53657e] hover:bg-[#f7f9fc]"
                            >
                              <Pencil size={12} />
                              Edit
                            </button>

                            {job.status === "draft" && (
                              <button
                                type="button"
                                disabled={actionJob === job.id}
                                onClick={() =>
                                  changeJobStatus(job, "published")
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2463eb] px-3 py-2 text-[9px] font-semibold text-white hover:bg-[#1f57d0] disabled:opacity-50"
                              >
                                <Send size={12} />
                                Publish
                              </button>
                            )}

                            {job.status === "published" && (
                              <button
                                type="button"
                                disabled={actionJob === job.id}
                                onClick={() =>
                                  changeJobStatus(job, "paused")
                                }
                                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[9px] font-semibold text-amber-700 disabled:opacity-50"
                              >
                                Pause
                              </button>
                            )}

                            {job.status === "paused" && (
                              <button
                                type="button"
                                disabled={actionJob === job.id}
                                onClick={() =>
                                  changeJobStatus(job, "published")
                                }
                                className="rounded-lg bg-[#2463eb] px-3 py-2 text-[9px] font-semibold text-white disabled:opacity-50"
                              >
                                Resume
                              </button>
                            )}

                            {(job.status === "published" ||
                              job.status === "paused") && (
                              <button
                                type="button"
                                disabled={actionJob === job.id}
                                onClick={() =>
                                  changeJobStatus(job, "closed")
                                }
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[9px] font-semibold text-red-600 disabled:opacity-50"
                              >
                                Close
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={actionJob === job.id}
                              onClick={() => deleteJob(job)}
                              aria-label={`Delete ${job.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 text-red-500 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                            </button>

                          </div>

                        </div>

                      </article>

                    ))}

                  </div>

                )}

              </div>

            </section>

          </div>

      </main>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#102a56]/40 p-3 backdrop-blur-[2px] sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="my-auto flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-2xl border border-[#e3eaf3] bg-white shadow-[0_24px_80px_rgba(16,42,86,0.22)]">
            {/* Modal header */}
            <div className="flex shrink-0 items-start justify-between border-b border-[#e8edf4] px-5 py-4 sm:px-7">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf4ff] text-[#2463eb]">
                  <BriefcaseBusiness size={19} />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#102a56]">
                    {editingJob !== null ? "Edit Job Opening" : "Create New Job"}
                  </h2>
                  <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-[#8190a6]">
                    Add the role details, responsibilities, and qualifications
                    candidates need to know.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8190a6] transition hover:bg-[#f3f6fa] hover:text-[#344762] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveJob} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
                {/* Basic information */}
                <section className="space-y-3">
                  <div>
                    <h3 className="text-[12px] font-bold text-[#263b5c]">
                      Basic information
                    </h3>
                    <p className="mt-0.5 text-[10px] text-[#8a98aa]">
                      Start with the job title and where the role belongs.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Job title <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        autoFocus
                        value={form.title}
                        onChange={(event) =>
                          updateForm("title", event.target.value)
                        }
                        placeholder="e.g. Full Stack Developer"
                        className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Department <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        value={form.department}
                        onChange={(event) =>
                          updateForm("department", event.target.value)
                        }
                        placeholder="e.g. Engineering"
                        className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Work location <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        value={form.location}
                        onChange={(event) =>
                          updateForm("location", event.target.value)
                        }
                        placeholder="e.g. Remote / Chandigarh"
                        className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                      />
                    </div>
                  </div>
                </section>

                <div className="border-t border-[#edf0f5]" />

                {/* Employment details */}
                <section className="space-y-3">
                  <div>
                    <h3 className="text-[12px] font-bold text-[#263b5c]">
                      Employment details
                    </h3>
                    <p className="mt-0.5 text-[10px] text-[#8a98aa]">
                      Specify the employment type, experience, and compensation.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Employment type
                      </label>
                      <select
                        value={form.job_type}
                        onChange={(event) =>
                          updateForm("job_type", event.target.value)
                        }
                        className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                      >
                        <option value="full_time">Full Time</option>
                        <option value="part_time">Part Time</option>
                        <option value="internship">Internship</option>
                        <option value="contract">Contract</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Experience required <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        value={form.experience_required}
                        onChange={(event) =>
                          updateForm("experience_required", event.target.value)
                        }
                        placeholder="e.g. Fresher / 0–2 years"
                        className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-[10px] font-semibold text-[#40536e]">
                        Annual salary range <span className="font-normal text-[#9aa6b5]">(optional, in LPA)</span>
                      </label>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[9px] text-[#8190a6]">Minimum salary (LPA)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.salary_min_lpa}
                            onChange={(event) => updateForm("salary_min_lpa", event.target.value)}
                            placeholder="e.g. 3"
                            className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[9px] text-[#8190a6]">Maximum salary (LPA)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.salary_max_lpa}
                            onChange={(event) => updateForm("salary_max_lpa", event.target.value)}
                            placeholder="e.g. 5"
                            className="h-10 w-full rounded-lg border border-[#dfe7f1] bg-white px-3 text-[11px] text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                          />
                        </div>
                      </div>
                      <p className="mt-1.5 text-[9px] text-[#91a0b2]">Example: enter 3 and 5 to save an annual range of ₹3–5 LPA.</p>
                    </div>
                  </div>
                </section>

                <div className="border-t border-[#edf0f5]" />

                {/* Role description */}
                <section className="space-y-4">
                  <div>
                    <h3 className="text-[12px] font-bold text-[#263b5c]">
                      Role description
                    </h3>
                    <p className="mt-0.5 text-[10px] text-[#8a98aa]">
                      Give candidates a clear picture of the role and expectations.
                    </p>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="block text-[10px] font-semibold text-[#40536e]">
                        Job description <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[9px] tabular-nums text-[#9aa6b5]">
                        {form.description.length} characters
                      </span>
                    </div>
                    <textarea
                      required
                      rows={4}
                      value={form.description}
                      onChange={(event) =>
                        updateForm("description", event.target.value)
                      }
                      placeholder="Describe the role, its purpose, and what the successful candidate will work on..."
                      className="w-full resize-y rounded-lg border border-[#dfe7f1] bg-white px-3 py-2.5 text-[11px] leading-relaxed text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="block text-[10px] font-semibold text-[#40536e]">
                        Key responsibilities
                        <span className="ml-1 font-normal text-[#9aa6b5]">(optional)</span>
                      </label>
                      <span className="text-[9px] tabular-nums text-[#9aa6b5]">
                        {form.responsibilities.length} characters
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={form.responsibilities}
                      onChange={(event) =>
                        updateForm("responsibilities", event.target.value)
                      }
                      placeholder="List the main tasks and responsibilities for this position..."
                      className="w-full resize-y rounded-lg border border-[#dfe7f1] bg-white px-3 py-2.5 text-[11px] leading-relaxed text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="block text-[10px] font-semibold text-[#40536e]">
                        Required skills and qualifications
                        <span className="ml-1 font-normal text-[#9aa6b5]">(optional)</span>
                      </label>
                      <span className="text-[9px] tabular-nums text-[#9aa6b5]">
                        {form.requirements.length} characters
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={form.requirements}
                      onChange={(event) =>
                        updateForm("requirements", event.target.value)
                      }
                      placeholder="List the technical skills, qualifications, tools, and experience candidates should have..."
                      className="w-full resize-y rounded-lg border border-[#dfe7f1] bg-white px-3 py-2.5 text-[11px] leading-relaxed text-[#263b5c] outline-none transition placeholder:text-[#a4afbd] focus:border-[#2463eb] focus:ring-2 focus:ring-[#2463eb]/10"
                    />
                  </div>
                </section>

                <div className="border-t border-[#edf0f5]" />

                {/* Publishing */}
                <section className="space-y-3">
                  <div>
                    <h3 className="text-[12px] font-bold text-[#263b5c]">
                      Publishing
                    </h3>
                    <p className="mt-0.5 text-[10px] text-[#8a98aa]">
                      Choose whether to publish this opening now or save it for later.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        form.status === "draft"
                          ? "border-[#2463eb] bg-[#f4f7ff]"
                          : "border-[#e3eaf3] hover:bg-[#fafbfd]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="job-status"
                        value="draft"
                        checked={form.status === "draft"}
                        onChange={() => updateForm("status", "draft")}
                        className="mt-0.5 accent-[#2463eb]"
                      />
                      <span>
                        <span className="block text-[10px] font-semibold text-[#344762]">
                          Save as draft
                        </span>
                        <span className="mt-1 block text-[9px] leading-relaxed text-[#8190a6]">
                          Keep this job private while you finish preparing it.
                        </span>
                      </span>
                    </label>

                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        form.status === "published"
                          ? "border-[#2463eb] bg-[#f4f7ff]"
                          : "border-[#e3eaf3] hover:bg-[#fafbfd]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="job-status"
                        value="published"
                        checked={form.status === "published"}
                        onChange={() => updateForm("status", "published")}
                        className="mt-0.5 accent-[#2463eb]"
                      />
                      <span>
                        <span className="block text-[10px] font-semibold text-[#344762]">
                          Publish immediately
                        </span>
                        <span className="mt-1 block text-[9px] leading-relaxed text-[#8190a6]">
                          Make this job opening available to candidates.
                        </span>
                      </span>
                    </label>
                  </div>
                </section>
              </div>

              {/* Modal footer */}
              <div className="flex shrink-0 flex-col-reverse justify-between gap-3 border-t border-[#e8edf4] bg-[#fbfcfe] px-5 py-4 sm:flex-row sm:items-center sm:px-7">
                <p className="text-[9px] text-[#91a0b2]">
                  <span className="text-red-500">*</span> Required fields
                </p>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={saving}
                    className="rounded-lg border border-[#dfe7f1] bg-white px-4 py-2.5 text-[10px] font-semibold text-[#53657e] transition hover:bg-[#f3f6fa] disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2463eb] px-5 py-2.5 text-[10px] font-semibold text-white transition hover:bg-[#1f57d0] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : form.status === "published" ? (
                      <Send size={13} />
                    ) : (
                      <Save size={13} />
                    )}

                    {saving
                      ? "Saving..."
                      : editingJob !== null
                        ? "Save Changes"
                        : form.status === "published"
                          ? "Create & Publish"
                          : "Save Draft"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
