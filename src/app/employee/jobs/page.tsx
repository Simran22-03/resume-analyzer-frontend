
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  MapPin,
  Clock,
  Search,
  FileText,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Upload,
  CalendarDays,
  Video,
  MapPin as LocationIcon,
  CircleCheck,
  Clock3,
} from "lucide-react";
import { api } from "@/lib/api";

type Job = {
  id: number;
  title: string;
  department: string;
  location: string;
  employment_type?: string;
  job_type?: string;
  description: string;
  requirements: string;
  responsibilities: string;
  experience?: string;
  experience_required?: string;
  salary_min?: string | number | null;
  salary_max?: string | number | null;
  salary_range?: string;
  application_deadline?: string | null;
};

type Resume = {
  id: number;
  file: string;
  uploaded_at?: string;
};

type Application = {
  id: number;
  job: number;
  job_title?: string;
  status: string;
  applied_at: string;
};

type EmployeeInterview = {
  id: number;
  application: number;
  job_title?: string;
  round_number: number;
  round_title: string;
  interview_type: string;
  mode: "online" | "offline";
  scheduled_at: string;
  duration_minutes: number;
  interviewer_name: string;
  meeting_url?: string;
  location?: string;
  instructions?: string;
  status: string;
  decision: string;
  evaluation?: {
    overall_score?: number;
    strengths?: string;
    improvement_areas?: string;
    interviewer_feedback?: string;
  };
};

export default function EmployeeJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<EmployeeInterview[]>([]);

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [selectedResume, setSelectedResume] = useState("");
  const [resumeMode, setResumeMode] = useState<"existing" | "upload">(
    "existing"
  );
  const [newResumeFile, setNewResumeFile] = useState<File | null>(null);

  const [coverLetter, setCoverLetter] = useState("");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [employmentFilter, setEmploymentFilter] = useState("all");

  const [activeTab, setActiveTab] = useState<"jobs" | "applications" | "interviews">("jobs");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [interviewError, setInterviewError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setInterviewError("");

    try {
      // Load the core employee Jobs page data first.
      // Interview API failures should not prevent jobs/applications from loading.
      const [jobsRes, resumesRes, applicationsRes] = await Promise.all([
        api.get("/recruitment/employee/jobs/"),
        api.get("/dashboard/resumes/"),
        api.get("/recruitment/employee/my-applications/"),
      ]);

      const jobsData = Array.isArray(jobsRes.data)
        ? jobsRes.data
        : jobsRes.data?.results ?? [];

      const resumesData = Array.isArray(resumesRes.data)
        ? resumesRes.data
        : resumesRes.data?.results ?? [];

      const applicationsData = Array.isArray(applicationsRes.data)
        ? applicationsRes.data
        : applicationsRes.data?.results ?? [];

      setJobs(jobsData);
      setResumes(resumesData);
      setApplications(applicationsData);

      // Fetch interviews separately so an interview endpoint error is visible
      // instead of being silently converted into an empty interview list.
      try {
        const interviewsRes = await api.get(
          "/hr-interviews/employee/my-interviews/"
        );

        const interviewsData = Array.isArray(interviewsRes.data)
          ? interviewsRes.data
          : interviewsRes.data?.results ?? [];

        if (!Array.isArray(interviewsData)) {
          throw new Error("The interview API returned an unexpected response.");
        }

        setInterviews(interviewsData);
      } catch (interviewErr: any) {
        console.error("Employee interviews loading error:", interviewErr);
        setInterviews([]);
        setInterviewError(
          interviewErr?.response?.data?.detail ||
            interviewErr?.response?.data?.message ||
            interviewErr?.message ||
            "Unable to load interview details. Please check the employee interview API."
        );
      }
    } catch (err: any) {
      console.error("Employee jobs loading error:", err);

      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to load jobs and applications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);



  const alreadyApplied = (jobId: number) =>
    applications.some(
      (application) => Number(application.job) === jobId
    );

  const getEmploymentType = (job: Job) => {
    const value = job.employment_type || job.job_type;
    if (!value) return "Not specified";
    return value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const getExperience = (job: Job) =>
    job.experience || job.experience_required || "Not specified";

  const getSalary = (job: Job) => {
    if (job.salary_range) return job.salary_range;
    const minimum = job.salary_min;
    const maximum = job.salary_max;
    if (minimum != null && maximum != null) return `₹${minimum} – ₹${maximum}`;
    if (minimum != null) return `From ₹${minimum}`;
    if (maximum != null) return `Up to ₹${maximum}`;
    return "Salary not specified";
  };

  const departments = Array.from(
    new Set(jobs.map((job) => job.department).filter((value): value is string => Boolean(value)))
  ).sort((a, b) => a.localeCompare(b));

  const employmentTypes = Array.from(
    new Set(jobs.map((job) => getEmploymentType(job)).filter((value) => value !== "Not specified"))
  ).sort((a, b) => a.localeCompare(b));

  const filteredJobs = jobs.filter((job) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      job.title?.toLowerCase().includes(query) ||
      job.department?.toLowerCase().includes(query) ||
      job.location?.toLowerCase().includes(query) ||
      job.description?.toLowerCase().includes(query);

    const matchesDepartment =
      departmentFilter === "all" || job.department === departmentFilter;

    const matchesEmployment =
      employmentFilter === "all" ||
      getEmploymentType(job).toLowerCase() === employmentFilter.toLowerCase();

    return matchesSearch && matchesDepartment && matchesEmployment;
  });

  // -----------------------------------------------------
  // RESET APPLICATION FORM
  // -----------------------------------------------------

  const resetApplicationForm = () => {
    setSelectedJob(null);
    setSelectedResume("");
    setResumeMode("existing");
    setNewResumeFile(null);
    setCoverLetter("");
    setError("");
  };

  // -----------------------------------------------------
  // HANDLE EXTERNAL PDF SELECTION
  // -----------------------------------------------------

  const handleResumeFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      setNewResumeFile(null);
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setNewResumeFile(null);
      event.target.value = "";
      setError("Please select a valid PDF resume.");
      return;
    }

    setError("");
    setNewResumeFile(file);
  };

  // -----------------------------------------------------
  // SUBMIT APPLICATION
  // -----------------------------------------------------

  const submitApplication = async () => {
    if (!selectedJob) return;

    if (resumeMode === "existing" && !selectedResume) {
      setError("Please select an existing resume.");
      return;
    }

    if (resumeMode === "upload" && !newResumeFile) {
      setError("Please upload your PDF resume.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("job", String(selectedJob.id));
      formData.append("cover_letter", coverLetter);

      if (resumeMode === "existing") {
        formData.append("resume", selectedResume);
      } else if (newResumeFile) {
        formData.append("resume_file", newResumeFile);
      }

      await api.post(
        "/recruitment/employee/applications/",
        formData
      );

      setSuccess(
        "Your application has been submitted successfully."
      );

      resetApplicationForm();

      await loadData();
    } catch (err: any) {
      console.error("Application submission error:", err);

      const responseData = err?.response?.data;

      setError(
        responseData?.detail ||
          responseData?.message ||
          responseData?.non_field_errors?.[0] ||
          responseData?.resume?.[0] ||
          responseData?.resume_file?.[0] ||
          responseData?.job?.[0] ||
          "Unable to submit your application."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // -----------------------------------------------------
  // FORMAT DATE
  // -----------------------------------------------------

  const formatDate = (value: string) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  };

  // -----------------------------------------------------
  // RESUME FILE NAME
  // -----------------------------------------------------

  const getResumeName = (resume: Resume) => {
    if (!resume.file) return `Resume ${resume.id}`;

    return resume.file.split("/").pop() || `Resume ${resume.id}`;
  };

  const getApplicationProgress = (status: string) => {
    const steps = ["applied", "under_review", "shortlisted", "interview", "selected"];
    if (status === "rejected") return -1;
    return Math.max(0, steps.indexOf(status));
  };

  const formatDateTime = (value: string) => {
    if (!value) return "To be confirmed";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "To be confirmed" : date.toLocaleString("en-IN", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  };

  const getApplicationStatusClass = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized === "selected") return "bg-[#e9f8f1] text-[#15945d]";
    if (normalized === "rejected") return "bg-[#fff0f0] text-[#d34d4d]";
    if (normalized === "interview") return "bg-[#f1edff] text-[#7656c8]";
    if (normalized === "shortlisted") return "bg-[#eaf3ff] text-[#2868c7]";
    if (normalized === "under_review") return "bg-[#fff7e8] text-[#bd7a18]";
    return "bg-[#edf3ff] text-[#3976cb]";
  };

  // -----------------------------------------------------
  // UI
  // -----------------------------------------------------

  return (
    <main className="min-h-screen w-full bg-[#f6f8fc]">
      {/* STANDARD EMPLOYEE PAGE HEADER — MATCHES RESUME BUILDER */}
      <header className="flex h-[74px] items-center justify-between border-b border-[#e3eaf3] bg-white px-6">
        <div>
          <h1 className="text-[18px] font-bold leading-tight text-[#102a56]">
            Career Opportunities
          </h1>
          <p className="mt-1 text-[10px] text-[#6f819d]">
            Explore available positions and apply using your uploaded resume.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="flex h-[40px] items-center gap-2 rounded-lg border border-[#dce5f0] bg-white px-4 text-[12px] font-medium text-[#60728d] transition hover:border-[#2463eb] hover:text-[#2463eb] disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <div className="w-full px-6 py-5">
        {/* ERROR */}

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">
            <AlertCircle size={15} />
            <span>{error}</span>

            <button onClick={() => setError("")} className="ml-auto">
              <X size={15} />
            </button>
          </div>
        )}

        {/* SUCCESS */}

        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-700">
            <CheckCircle2 size={15} />
            <span>{success}</span>

            <button onClick={() => setSuccess("")} className="ml-auto">
              <X size={15} />
            </button>
          </div>
        )}

        {interviewError && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Interview details could not be loaded.</p>
              <p className="mt-1">{interviewError}</p>
              <p className="mt-1 text-[11px]">
                Jobs and applications are still available. Use Refresh after the backend endpoint is corrected.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInterviewError("")}
              className="ml-auto shrink-0"
              aria-label="Dismiss interview error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* EMPLOYEE RECRUITMENT OVERVIEW */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Available Jobs", value: jobs.length, icon: BriefcaseBusiness, tone: "bg-[#edf4ff] text-[#2463eb]" },
            { label: "Applications Sent", value: applications.length, icon: FileText, tone: "bg-[#eef7ff] text-[#3976cb]" },
            { label: "Interviews Scheduled", value: interviews.filter((item) => item.status === "scheduled").length, icon: CalendarDays, tone: "bg-[#f2edff] text-[#7656c8]" },
            { label: "Completed Interviews", value: interviews.filter((item) => item.status === "completed").length, icon: CircleCheck, tone: "bg-[#e9f8f1] text-[#15945d]" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-2xl border border-[#e3eaf3] bg-white p-4 shadow-[0_3px_12px_rgba(25,53,91,0.035)]">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-[#8192a9]">{item.label}</p>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.tone}`}><Icon size={17} /></span>
                </div>
                <p className="mt-3 text-2xl font-semibold text-[#102a56]">{item.value}</p>
              </div>
            );
          })}
        </div>

        {/* TABS */}

        <div className="mb-5 flex gap-6 border-b border-[#e3eaf3]">
          <button
            onClick={() => setActiveTab("jobs")}
            className={`pb-3 text-xs font-medium ${
              activeTab === "jobs"
                ? "border-b-2 border-[#3976cb] text-[#3976cb]"
                : "text-[#91a0b3]"
            }`}
          >
            Available Jobs ({jobs.length})
          </button>

          <button
            onClick={() => setActiveTab("applications")}
            className={`pb-3 text-xs font-medium ${
              activeTab === "applications"
                ? "border-b-2 border-[#3976cb] text-[#3976cb]"
                : "text-[#91a0b3]"
            }`}
          >
            My Applications ({applications.length})
          </button>
          <button
            onClick={() => setActiveTab("interviews")}
            className={`pb-3 text-xs font-medium ${activeTab === "interviews" ? "border-b-2 border-[#3976cb] text-[#3976cb]" : "text-[#91a0b3]"}`}
          >
            Interviews ({interviews.length})
          </button>
        </div>

        {/* AVAILABLE JOBS */}

        {activeTab === "jobs" && (
          <>
            <section className="mb-5 rounded-2xl border border-[#e5ebf4] bg-white p-4 shadow-[0_4px_18px_rgba(31,57,91,0.04)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#18345b]">Find your next opportunity</h2>
                  <p className="mt-1 text-[11px] text-[#8493a8]">
                    Search and refine roles that match your interests.
                  </p>
                </div>
                <span className="rounded-full bg-[#edf4ff] px-3 py-1.5 text-[10px] font-semibold text-[#3269c8]">
                  {filteredJobs.length} {filteredJobs.length === 1 ? "position" : "positions"} found
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(220px,1fr)_190px_190px]">
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#91a0b3]"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by job title, skill, department or location..."
                    className="h-11 w-full rounded-xl border border-[#e3eaf3] bg-[#fbfcfe] pl-10 pr-3 text-xs text-[#284365] outline-none transition placeholder:text-[#9aa8b9] focus:border-[#7da4e8] focus:bg-white focus:ring-3 focus:ring-[#eaf1ff]"
                  />
                </div>

                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className="h-11 w-full rounded-xl border border-[#e3eaf3] bg-[#fbfcfe] px-3 text-xs text-[#526782] outline-none transition focus:border-[#7da4e8] focus:bg-white"
                  aria-label="Filter by department"
                >
                  <option value="all">All departments</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>{department}</option>
                  ))}
                </select>

                <select
                  value={employmentFilter}
                  onChange={(event) => setEmploymentFilter(event.target.value)}
                  className="h-11 w-full rounded-xl border border-[#e3eaf3] bg-[#fbfcfe] px-3 text-xs text-[#526782] outline-none transition focus:border-[#7da4e8] focus:bg-white"
                  aria-label="Filter by employment type"
                >
                  <option value="all">All job types</option>
                  {employmentTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              {(search || departmentFilter !== "all" || employmentFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setDepartmentFilter("all");
                    setEmploymentFilter("all");
                  }}
                  className="mt-3 text-[10px] font-semibold text-[#3976cb] transition hover:text-[#2459c8]"
                >
                  Clear all filters
                </button>
              )}
            </section>

            <div className="flex flex-col gap-6">
              {/* JOB OPPORTUNITIES */}
              <section className="min-w-0">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#18345b]">Available positions</h2>
                    <p className="mt-1 text-[10px] text-[#91a0b3]">Explore roles published by the HR team.</p>
                  </div>
                  <span className="text-[10px] font-medium text-[#8292a8]">{filteredJobs.length} results</span>
                </div>
                {loading ? (
                  <div className="rounded-xl border border-[#e3eaf3] bg-white py-16 text-center text-xs text-[#91a0b3]">
                    Loading available jobs...
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="w-full rounded-xl border border-[#e3eaf3] bg-white py-16 text-center">
                    <BriefcaseBusiness size={30} className="mx-auto mb-3 text-[#91a0b3]" />
                    <p className="text-sm font-semibold text-[#526782]">No jobs available</p>
                    <p className="mt-1 text-xs text-[#91a0b3]">Published job opportunities will appear here.</p>
                  </div>
                ) : (
                  <div className="grid w-full grid-cols-1 gap-4">
                    {filteredJobs.map((job) => (
                      <div
                        key={job.id}
                        className="flex min-w-0 flex-col rounded-2xl border border-[#e3eaf3] bg-white p-6 shadow-[0_3px_12px_rgba(25,53,91,0.035)] transition duration-200 hover:border-[#b8ccef] hover:shadow-[0_10px_24px_rgba(31,76,135,0.07)]"
                      >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#18345b]">
                          {job.title}
                        </h2>

                        <p className="mt-1 text-[11px] font-medium text-[#6684ad]">
                          {job.department}
                        </p>
                      </div>

                      <BriefcaseBusiness
                        size={19}
                        className="shrink-0 text-[#6684ad]"
                      />
                    </div>

                    <div className="my-4 flex flex-wrap gap-2 text-[10px] text-[#71839b]">
                      <span className="flex items-center gap-1 rounded-lg bg-[#f5f8fc] px-2.5 py-1.5">
                        <MapPin size={12} />
                        {job.location || "Not specified"}
                      </span>

                      <span className="flex items-center gap-1 rounded-lg bg-[#f5f8fc] px-2.5 py-1.5">
                        <Clock size={12} />
                        {getEmploymentType(job)}
                      </span>
                    </div>

                    <p className="max-w-5xl text-[12px] leading-7 text-[#71839b]">
                      {job.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-lg border border-[#edf1f6] bg-[#fafbfd] px-2.5 py-1.5 text-[10px] text-[#60728d]">
                        Experience: {getExperience(job)}
                      </span>
                      {job.application_deadline && (
                        <span className="rounded-lg border border-[#edf1f6] bg-[#fafbfd] px-2.5 py-1.5 text-[10px] text-[#60728d]">
                          Apply by: {formatDate(job.application_deadline)}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#edf1f6] pt-4">
                      <span className="text-[11px] font-semibold text-[#21845f]">
                        {getSalary(job)}
                      </span>

                      {alreadyApplied(job.id) ? (
                        <span className="rounded-md bg-[#eaf7f0] px-3 py-2 text-[11px] font-semibold text-[#21845f]">
                          Applied
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedJob(job);
                            setSelectedResume("");
                            setResumeMode("existing");
                            setNewResumeFile(null);
                            setCoverLetter("");
                            setError("");
                          }}
                          className="shrink-0 rounded-lg bg-[#326ce5] px-4 py-2.5 text-[10px] font-semibold text-white shadow-[0_3px_8px_rgba(50,108,229,0.18)] transition hover:bg-[#2459c8]"
                        >
                          View & Apply
                        </button>
                      )}
                    </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* APPLICATION + INTERVIEW SIDEBAR */}
              <aside className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                <section className="h-full rounded-2xl border border-[#e3eaf3] bg-white p-5 shadow-[0_3px_12px_rgba(25,53,91,0.035)]">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[#284365]">Application Status</h2>
                      <p className="mt-1 text-[10px] text-[#91a0b3]">A quick look at your recent applications.</p>
                    </div>
                    <span className="rounded-lg bg-[#edf4ff] p-2 text-[#3976cb]"><FileText size={16} /></span>
                  </div>
                  {applications.length === 0 ? (
                    <div className="rounded-lg bg-[#f8faff] px-3 py-5 text-center">
                      <FileText size={22} className="mx-auto mb-2 text-[#9aabc0]" />
                      <p className="text-[11px] font-medium text-[#526782]">No applications yet</p>
                      <p className="mt-1 text-[10px] text-[#91a0b3]">Apply to a job to start tracking your progress.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {applications.slice(0, 3).map((application) => {
                        const status = (application.status || "applied").toLowerCase();
                        const progress = getApplicationProgress(status);
                        const stages = ["Applied", "Under Review", "Shortlisted", "Interview", "Selected"];
                        return (
                          <div key={application.id} className="rounded-lg border border-[#edf1f6] p-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className="min-w-0 truncate text-[11px] font-semibold text-[#284365]">{application.job_title || `Job #${application.job}`}</p>
                              <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold capitalize ${getApplicationStatusClass(status)}`}>{status.replaceAll("_", " ")}</span>
                            </div>
                            <div className="mt-3 grid grid-cols-5 gap-1">
                              {stages.map((stage, index) => <div key={stage} className={`h-1.5 rounded-full ${status === "rejected" ? "bg-[#f4dede]" : progress >= index ? "bg-[#3976cb]" : "bg-[#e8edf4]"}`} />)}
                            </div>
                            <p className="mt-2 text-[9px] text-[#91a0b3]">Applied {formatDate(application.applied_at)}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <button type="button" onClick={() => setActiveTab("applications")} className="mt-4 w-full rounded-lg border border-[#dce7f5] bg-[#f8faff] px-3 py-2.5 text-[10px] font-semibold text-[#3976cb] transition hover:bg-[#edf4ff]">View all applications</button>
                </section>

                <section className="h-full rounded-2xl border border-[#e3eaf3] bg-white p-5 shadow-[0_3px_12px_rgba(25,53,91,0.035)]">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[#284365]">Interview Updates</h2>
                      <p className="mt-1 text-[10px] text-[#91a0b3]">Your interview schedule and next steps.</p>
                    </div>
                    <span className="rounded-lg bg-[#f2edff] p-2 text-[#7656c8]"><CalendarDays size={16} /></span>
                  </div>
                  {interviews.length === 0 ? (
                    <div className="rounded-lg bg-[#fbfaff] px-3 py-5 text-center">
                      <CalendarDays size={22} className="mx-auto mb-2 text-[#a393cf]" />
                      <p className="text-[11px] font-medium text-[#526782]">
                        {interviewError ? "Interview details unavailable" : "No interviews scheduled"}
                      </p>
                      <p className="mt-1 text-[10px] leading-4 text-[#91a0b3]">
                        {interviewError
                          ? "The interview service could not be reached. Check the warning above and try refreshing."
                          : "If HR schedules an interview, the date, time and joining details will appear here."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {interviews.slice(0, 2).map((interview) => (
                        <div key={interview.id} className="rounded-lg border border-[#edf1f6] p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[11px] font-semibold text-[#284365]">{interview.job_title || "Interview"}</p>
                            <span className="rounded-full bg-[#f2edff] px-2 py-1 text-[9px] font-semibold capitalize text-[#7656c8]">{interview.status.replaceAll("_", " ")}</span>
                          </div>
                          <p className="mt-2 flex items-center gap-2 text-[10px] text-[#60728d]"><CalendarDays size={12} className="text-[#7656c8]" />{formatDateTime(interview.scheduled_at)}</p>
                          <p className="mt-1 flex items-center gap-2 text-[10px] text-[#8192a9]"><Clock3 size={12} />{interview.duration_minutes} minutes · {interview.mode}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <button type="button" onClick={() => setActiveTab("interviews")} className="mt-4 w-full rounded-lg border border-[#e5def8] bg-[#fbfaff] px-3 py-2.5 text-[10px] font-semibold text-[#7656c8] transition hover:bg-[#f2edff]">View interview details</button>
                </section>

              </aside>
            </div>
          </>
        )}

        {/* MY APPLICATIONS */}
        {activeTab === "applications" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#e3eaf3] bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#284365]">Application Progress</h2>
                  <p className="mt-1 text-[10px] text-[#91a0b3]">Track each application as it moves through the recruitment process.</p>
                </div>
                <span className="rounded-full bg-[#edf4ff] px-3 py-1.5 text-[10px] font-medium text-[#3976cb]">{applications.length} total</span>
              </div>
              {applications.length === 0 ? (
                <div className="py-12 text-center"><FileText size={28} className="mx-auto mb-3 text-[#91a0b3]" /><p className="text-xs font-semibold text-[#526782]">No applications submitted yet</p><p className="mt-1 text-[10px] text-[#91a0b3]">Your submitted applications will appear here.</p></div>
              ) : (
                <div className="space-y-4">
                  {applications.map((application) => {
                    const status = (application.status || "applied").toLowerCase();
                    const progress = getApplicationProgress(status);
                    const stages = ["Applied", "Under Review", "Shortlisted", "Interview", "Selected"];
                    return (
                      <div key={application.id} className="rounded-xl border border-[#edf1f6] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div><h3 className="text-xs font-semibold text-[#284365]">{application.job_title || `Job #${application.job}`}</h3><p className="mt-1 text-[10px] text-[#91a0b3]">Applied on {formatDate(application.applied_at)}</p></div>
                          <span className={`rounded-full px-3 py-1.5 text-[10px] font-semibold capitalize ${getApplicationStatusClass(status)}`}>{status.replaceAll("_", " ")}</span>
                        </div>
                        {status === "rejected" ? (
                          <div className="mt-4 rounded-lg bg-[#fff5f5] px-3 py-2 text-[10px] text-[#c45b5b]">This application is no longer active. You can continue exploring other opportunities.</div>
                        ) : (
                          <div className="mt-5 grid grid-cols-5 gap-2">
                            {stages.map((stage, index) => {
                              const active = progress >= index;
                              return <div key={stage}><div className={`h-1.5 rounded-full ${active ? "bg-[#3976cb]" : "bg-[#e8edf4]"}`} /><p className={`mt-2 text-center text-[9px] ${active ? "font-semibold text-[#3976cb]" : "text-[#a0adbd]"}`}>{stage}</p></div>;
                            })}
                          </div>
                        )}
                        {status === "interview" && <button onClick={() => setActiveTab("interviews")} className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-[#7656c8] hover:underline">View interview details <CalendarDays size={12} /></button>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* INTERVIEW SCHEDULE AND FEEDBACK */}
        {activeTab === "interviews" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#e3eaf3] bg-white p-5">
              <div className="mb-4"><h2 className="text-sm font-semibold text-[#284365]">Interview Schedule</h2><p className="mt-1 text-[10px] text-[#91a0b3]">Invitations, interview details and feedback shared by HR.</p></div>
              {interviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#dce5f0] bg-[#fbfcfe] py-14 text-center">
                  <CalendarDays size={30} className="mx-auto mb-3 text-[#91a0b3]" />
                  <p className="text-xs font-semibold text-[#526782]">
                    {interviewError ? "Interview details unavailable" : "No interview invitations yet"}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-[10px] leading-5 text-[#91a0b3]">
                    {interviewError
                      ? "The interview service could not be reached. Check the warning above and refresh after resolving the API issue."
                      : "When HR schedules an interview for one of your applications, its date, time and joining details will appear here."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {interviews.map((interview) => (
                    <div key={interview.id} className="rounded-xl border border-[#e6eaf2] p-4">
                      <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-wide text-[#8192a9]">{interview.round_title || `Round ${interview.round_number}`}</p><h3 className="mt-1 text-sm font-semibold text-[#284365]">{interview.job_title || "Interview"}</h3><p className="mt-1 text-[10px] capitalize text-[#8192a9]">{interview.interview_type} interview · {interview.duration_minutes} minutes</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold capitalize ${interview.status === "scheduled" ? "bg-[#f2edff] text-[#7656c8]" : interview.status === "completed" ? "bg-[#e9f8f1] text-[#15945d]" : "bg-[#f2f4f7] text-[#718096]"}`}>{interview.status.replaceAll("_", " ")}</span></div>
                      <div className="mt-4 space-y-2 rounded-lg bg-[#f8faff] p-3 text-[10px] text-[#60728d]"><p className="flex items-center gap-2"><CalendarDays size={13} className="text-[#3976cb]" />{formatDateTime(interview.scheduled_at)}</p><p className="flex items-center gap-2">{interview.mode === "online" ? <Video size={13} className="text-[#3976cb]" /> : <LocationIcon size={13} className="text-[#3976cb]" />}{interview.mode === "online" ? "Online interview" : interview.location || "In-person interview"}</p><p className="flex items-center gap-2"><Clock3 size={13} className="text-[#3976cb]" />Interviewer: {interview.interviewer_name}</p></div>
                      {interview.instructions && <p className="mt-3 whitespace-pre-line text-[10px] leading-5 text-[#71839b]">{interview.instructions}</p>}
                      {interview.status === "scheduled" && interview.mode === "online" && interview.meeting_url && <a href={interview.meeting_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-md bg-[#326ce5] px-3 py-2 text-[10px] font-medium text-white hover:bg-[#2459c8]">Join interview</a>}
                      {interview.evaluation && <div className="mt-4 border-t border-[#edf1f6] pt-3"><p className="text-[10px] font-semibold text-[#284365]">HR Feedback {interview.evaluation.overall_score != null ? `· ${interview.evaluation.overall_score}/10` : ""}</p>{interview.evaluation.strengths && <p className="mt-2 text-[10px] leading-5 text-[#60728d]"><b>Strengths:</b> {interview.evaluation.strengths}</p>}{interview.evaluation.improvement_areas && <p className="mt-1 text-[10px] leading-5 text-[#60728d]"><b>Improvement areas:</b> {interview.evaluation.improvement_areas}</p>}{interview.evaluation.interviewer_feedback && <p className="mt-1 text-[10px] leading-5 text-[#60728d]"><b>Feedback:</b> {interview.evaluation.interviewer_feedback}</p>}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* APPLICATION MODAL */}

      {selectedJob && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-[580px] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">

            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#284365]">
                  Apply for {selectedJob.title}
                </h2>

                <p className="mt-1 text-xs text-[#91a0b3]">
                  {selectedJob.department} · {selectedJob.location}
                </p>
              </div>

              <button
                onClick={resetApplicationForm}
                className="rounded-md p-1 text-[#8192a9] hover:bg-[#f0f3f7]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-5 space-y-4">
              <div>
                <h3 className="mb-2 text-xs font-semibold text-[#284365]">
                  Job Description
                </h3>

                <p className="whitespace-pre-line text-xs leading-6 text-[#71839b]">
                  {selectedJob.description}
                </p>
              </div>

              {selectedJob.requirements && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-[#284365]">
                    Requirements
                  </h3>

                  <p className="whitespace-pre-line text-xs leading-6 text-[#71839b]">
                    {selectedJob.requirements}
                  </p>
                </div>
              )}

              {selectedJob.responsibilities && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-[#284365]">
                    Responsibilities
                  </h3>

                  <p className="whitespace-pre-line text-xs leading-6 text-[#71839b]">
                    {selectedJob.responsibilities}
                  </p>
                </div>
              )}
            </div>

            {/* RESUME SELECTION */}

            <div className="border-t border-[#edf1f6] pt-5">
              <label className="mb-3 block text-xs font-semibold text-[#284365]">
                Select Resume *
              </label>

              {/* RESUME OPTIONS */}

              <div className="mb-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setResumeMode("existing");
                    setNewResumeFile(null);
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-medium transition ${
                    resumeMode === "existing"
                      ? "border-[#3976cb] bg-[#edf4ff] text-[#3976cb]"
                      : "border-[#e3eaf3] bg-white text-[#71839b] hover:bg-[#f8faff]"
                  }`}
                >
                  <FileText size={15} />
                  My Resumes
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResumeMode("upload");
                    setSelectedResume("");
                    setError("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-xs font-medium transition ${
                    resumeMode === "upload"
                      ? "border-[#3976cb] bg-[#edf4ff] text-[#3976cb]"
                      : "border-[#e3eaf3] bg-white text-[#71839b] hover:bg-[#f8faff]"
                  }`}
                >
                  <Upload size={15} />
                  Upload New
                </button>
              </div>

              {/* EXISTING RESUMES */}

              {resumeMode === "existing" && (
                <div>
                  <select
                    value={selectedResume}
                    onChange={(event) =>
                      setSelectedResume(event.target.value)
                    }
                    className="h-10 w-full rounded-md border border-[#e3eaf3] bg-white px-3 text-xs text-[#60728d] outline-none focus:border-[#8aabe0]"
                  >
                    <option value="">Choose an uploaded resume</option>

                    {resumes.map((resume) => (
                      <option
                        key={resume.id}
                        value={String(resume.id)}
                      >
                        {getResumeName(resume)}
                      </option>
                    ))}
                  </select>

                  {resumes.length === 0 && (
                    <p className="mt-2 text-[10px] text-[#c17a35]">
                      You don't have any saved resumes. Choose Upload New to
                      submit a PDF directly from your computer.
                    </p>
                  )}
                </div>
              )}

              {/* UPLOAD NEW RESUME */}

              {resumeMode === "upload" && (
                <div className="rounded-lg border border-dashed border-[#b9cce5] bg-[#f8faff] p-4">
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2">
                    <div className="rounded-full bg-[#e9f1ff] p-3">
                      <Upload size={20} className="text-[#3976cb]" />
                    </div>

                    <span className="text-xs font-semibold text-[#284365]">
                      Choose your PDF resume
                    </span>

                    <span className="text-[10px] text-[#91a0b3]">
                      PDF files only
                    </span>

                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleResumeFileChange}
                      className="hidden"
                    />
                  </label>

                  {newResumeFile && (
                    <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-[#e3eaf3] bg-white p-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText
                          size={16}
                          className="shrink-0 text-[#3976cb]"
                        />

                        <span className="truncate text-xs text-[#526782]">
                          {newResumeFile.name}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setNewResumeFile(null)}
                        className="shrink-0 text-[#91a0b3] hover:text-red-500"
                        title="Remove resume"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* COVER LETTER */}

              <label className="mb-2 mt-5 block text-xs font-semibold text-[#284365]">
                Cover Letter (Optional)
              </label>

              <textarea
                value={coverLetter}
                onChange={(event) => setCoverLetter(event.target.value)}
                rows={4}
                placeholder="Write a short introduction about yourself..."
                className="w-full resize-none rounded-md border border-[#e3eaf3] p-3 text-xs outline-none focus:border-[#8aabe0]"
              />

              {/* SUBMIT */}

              <button
                onClick={submitApplication}
                disabled={
                  submitting ||
                  (resumeMode === "existing" && !selectedResume) ||
                  (resumeMode === "upload" && !newResumeFile)
                }
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#326ce5] text-xs font-medium text-white hover:bg-[#2459c8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={14} />
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
