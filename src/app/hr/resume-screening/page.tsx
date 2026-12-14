
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  FileSearch,
  FileText,
  Search,
  RefreshCw,
  Users,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Sparkles,
  X,
  Award,
  Target,
  AlertTriangle,
  Lightbulb,
  Eye,
  Play,
  ClipboardList,
  PenLine,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import api from "@/lib/api";

type Job = {
  id: number;
  title: string;
  department: string;
  status: "draft" | "published" | "paused" | "closed";
};

type ApplicationStatus =
  | "applied"
  | "under_review"
  | "shortlisted"
  | "interview"
  | "selected"
  | "rejected";

type CandidateApplication = {
  id: number;
  candidate_id: number;
  job: number;
  candidate_name: string;
  candidate_email: string;
  target_role: string;
  department: string;
  experience: string;
  ats_score: number | null;
  stage: ApplicationStatus;
  applied_at: string;
  resume_id: number | null;
  resume_name: string | null;
  resume_url: string | null;
  screened_at?: string | null;
};

type UploadedManualCandidate = {
  id: number;
  manual_resume_id: number;
  job: number;
  candidate_name: string;
  candidate_email: string;
  target_role: string;
  department: string;
  experience: string;
  ats_score: null;
  stage: ApplicationStatus;
  applied_at: string;
  resume_id: null;
  resume_name: string;
  resume_url: string;
  source: "uploaded";
};

type ManualCandidate = (CandidateApplication & { source?: "application" }) | UploadedManualCandidate;

type AIUploadedResume = {
  id: number;
  job: number;
  job_title: string;
  filename: string;
  status: "completed" | "failed";
  ats_score: number | null;
  matched_skills: string[];
  missing_skills: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  ai_feedback: string;
  error_message: string;
  resume_url: string | null;
  created_at: string | null;
};

type ScreeningReport = {
  id: number;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  ats_score: number | null;
  matched_skills: string[];
  missing_skills: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  ai_feedback: string;
  screened_at: string;
};

const stageLabels: Record<ApplicationStatus, string> = {
  applied: "Applied",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  selected: "Selected",
  rejected: "Rejected",
};

function normalizeStatus(status: string): ApplicationStatus {
  const validStatuses: ApplicationStatus[] = [
    "applied",
    "under_review",
    "shortlisted",
    "interview",
    "selected",
    "rejected",
  ];

  return validStatuses.includes(status as ApplicationStatus)
    ? (status as ApplicationStatus)
    : "applied";
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStageStyle(stage: ApplicationStatus) {
  switch (stage) {
    case "shortlisted":
    case "selected":
      return "bg-[#eaf7f0] text-[#328b67]";
    case "interview":
      return "bg-[#edf3ff] text-[#3976cb]";
    case "rejected":
      return "bg-[#fff0f0] text-[#cf6262]";
    case "under_review":
      return "bg-[#fff7e8] text-[#b98532]";
    default:
      return "bg-[#f0f3f7] text-[#71839b]";
  }
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|•/)
      .map((item) => item.replace(/^[-*]\s*/, "").trim())
      .filter(Boolean);
  }

  return [];
}

function getErrorMessage(err: unknown, fallback: string) {
  if (
    typeof err === "object" &&
    err !== null &&
    "response" in err
  ) {
    const response = (
      err as {
        response?: {
          data?: {
            detail?: string;
            message?: string;
          };
        };
      }
    ).response;

    return (
      response?.data?.detail ||
      response?.data?.message ||
      fallback
    );
  }

  return fallback;
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center px-5 py-8 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#e7edf5] bg-[#f8faff] text-[#8da0ba]">
        <FileSearch size={20} />
      </div>

      <h3 className="text-[12px] font-semibold text-[#526782]">
        {title}
      </h3>

      <p className="mt-1 max-w-[380px] text-[10px] leading-5 text-[#91a0b3]">
        {description}
      </p>
    </div>
  );
}

function ReportSection({
  title,
  icon,
  items,
  emptyText,
  color,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  emptyText: string;
  color: string;
}) {
  return (
    <section className="rounded-lg border border-[#e8edf4] bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className={color}>{icon}</span>

        <h3 className="text-[11px] font-semibold text-[#284365]">
          {title}
        </h3>
      </div>

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="flex items-start gap-2 text-[10px] leading-5 text-[#60728d]"
            >
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#9aabc0]" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[10px] text-[#9aa8b9]">
          {emptyText}
        </p>
      )}
    </section>
  );
}

export default function ResumeScreeningPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [aiUploadedResumes, setAiUploadedResumes] = useState<AIUploadedResume[]>([]);
  const [aiListLoading, setAiListLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [screeningIds, setScreeningIds] = useState<number[]>([]);
  const [screeningErrors, setScreeningErrors] = useState<
    Record<number, string>
  >({});
  const [screeningSuccess, setScreeningSuccess] = useState("");

  const [selectedApplication, setSelectedApplication] =
    useState<CandidateApplication | null>(null);

  const [screeningReport, setScreeningReport] =
    useState<ScreeningReport | null>(null);

  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  // Candidate comparison (available only for one selected job)
  const [selectedCompareIds, setSelectedCompareIds] = useState<number[]>([]);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonReports, setComparisonReports] = useState<ScreeningReport[]>([]);
  const [comparisonError, setComparisonError] = useState("");

  // Candidate status management
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ApplicationStatus>("shortlisted");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [statusUpdatingIds, setStatusUpdatingIds] = useState<number[]>([]);
  const [statusMessage, setStatusMessage] = useState("");

  // HR external resume upload for HUMAN review only
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"ai" | "manual">("ai");
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadingResumes, setUploadingResumes] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadResults, setUploadResults] = useState<any[]>([]);
  const [uploadSummary, setUploadSummary] = useState("");
  const [uploadedManualCandidates, setUploadedManualCandidates] = useState<UploadedManualCandidate[]>([]);

  // HR manual evaluation session: selected candidates are reviewed one by one.
  const [manualOpen, setManualOpen] = useState(false);
  const [manualIndex, setManualIndex] = useState(0);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualSavedIds, setManualSavedIds] = useState<number[]>([]);
  const [manualError, setManualError] = useState("");
  const [manualScores, setManualScores] = useState({ technical_skills: 5, relevant_experience: 5, projects: 5, education: 5, communication: 5, overall_suitability: 5 });
  const [manualStrengths, setManualStrengths] = useState("");
  const [manualWeaknesses, setManualWeaknesses] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualRecommendation, setManualRecommendation] = useState<"shortlisted" | "under_review" | "rejected">("under_review");
  const [manualQueue, setManualQueue] = useState<ManualCandidate[]>([]);
  const manualCandidates = manualQueue;
  const currentManualCandidate = manualCandidates[manualIndex] ?? null;

  const openManualEvaluation = () => {
    if (!selectedIds.length) return;
    setManualQueue(applications.filter((application) => selectedIds.includes(application.id)));
    setManualIndex(0);
    setManualSavedIds([]);
    setManualError("");
    setManualScores({ technical_skills: 5, relevant_experience: 5, projects: 5, education: 5, communication: 5, overall_suitability: 5 });
    setManualStrengths("");
    setManualWeaknesses("");
    setManualNotes("");
    setManualRecommendation("under_review");
    setManualOpen(true);
  };

  const saveManualEvaluation = async () => {
    if (!currentManualCandidate || manualSaving) return;
    setManualSaving(true);
    setManualError("");
    try {
      const evaluationUrl = "source" in currentManualCandidate && currentManualCandidate.source === "uploaded"
        ? `/recruitment/hr/manual-resumes/${currentManualCandidate.manual_resume_id}/manual-evaluation/`
        : `/recruitment/hr/applications/${currentManualCandidate.id}/manual-evaluation/`;
      await api.post(evaluationUrl, {
        ...manualScores,
        strengths: manualStrengths,
        weaknesses: manualWeaknesses,
        hr_notes: manualNotes,
        recommendation: manualRecommendation,
      });
      const savedKey = "source" in currentManualCandidate && currentManualCandidate.source === "uploaded"
        ? -currentManualCandidate.manual_resume_id
        : currentManualCandidate.id;
      setManualSavedIds((previous) => previous.includes(savedKey) ? previous : [...previous, savedKey]);
      if (manualIndex < manualCandidates.length - 1) {
        setManualIndex((previous) => previous + 1);
        setManualScores({ technical_skills: 5, relevant_experience: 5, projects: 5, education: 5, communication: 5, overall_suitability: 5 });
        setManualStrengths(""); setManualWeaknesses(""); setManualNotes(""); setManualRecommendation("under_review");
      } else {
        setManualOpen(false);
        setSelectedIds([]);
        setUploadedManualCandidates([]);
        setStatusMessage(`Manual evaluations saved for ${manualSavedIds.length + 1} candidate(s).`);
        await loadData();
      }
    } catch (err: unknown) {
      setManualError(getErrorMessage(err, "Unable to save manual evaluation. Check that the manual evaluation backend endpoint is installed."));
    } finally {
      setManualSaving(false);
    }
  };

  const openResumeUpload = () => {
    setUploadError("");
    setUploadFiles([]);
    setUploadResults([]);
    setUploadSummary("");
    setUploadMode("ai");
    setUploadModalOpen(true);
  };

  const submitResumeUploads = async () => {
    if (selectedJob === "all") {
      setUploadError("Please select one specific job before uploading resumes.");
      return;
    }
    if (!uploadFiles.length) {
      setUploadError("Choose at least one PDF resume.");
      return;
    }
    if (uploadFiles.length > 10) {
      setUploadError("You can upload a maximum of 10 resumes at a time.");
      return;
    }
    const invalid = uploadFiles.find((file) => !file.name.toLowerCase().endsWith(".pdf") || file.size > 10 * 1024 * 1024);
    if (invalid) {
      setUploadError(`${invalid.name}: upload PDF files smaller than 10 MB.`);
      return;
    }

    setUploadingResumes(true);
    setUploadError("");
    const formData = new FormData();
    formData.append("job_id", selectedJob);
    uploadFiles.forEach((file) => formData.append("files", file));
    try {
      if (uploadMode === "ai") {
        // AI workflow: this endpoint extracts PDF text, calls the existing Groq analyzer,
        // and persists ATS results in ManualResumeScreening. It does not create HR scores.
        const response = await api.post("/recruitment/hr/manual-resume-screening/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const data = response.data || {};
        const results = Array.isArray(data.results) ? data.results : [];
        setUploadResults(results);
        setUploadSummary(`AI analysis finished: ${Number(data.completed ?? results.filter((item: any) => item.status === "completed").length)} completed, ${Number(data.failed ?? results.filter((item: any) => item.status === "failed").length)} failed. Groq generated the ATS analysis; HR manual scores remain separate.`);
        setUploadFiles([]);
        // Refresh the persistent AI-upload list after the backend saves the records.
        const listResponse = await api.get("/recruitment/hr/manual-resume-screening/");
        const listData = Array.isArray(listResponse.data)
          ? listResponse.data
          : listResponse.data?.results ?? [];
        setAiUploadedResumes(listData);
      } else {
        // Manual workflow: upload/store PDFs only. No Groq call is made.
        const response = await api.post("/recruitment/hr/manual-resumes/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const data = response.data || {};
        const uploaded = Array.isArray(data.candidates) ? data.candidates : (Array.isArray(data.results) ? data.results : []);
        const candidates: UploadedManualCandidate[] = uploaded
          .filter((item: any) => item.id && (item.resume_url || item.file_url))
          .map((item: any) => ({
            id: -Number(item.id), manual_resume_id: Number(item.id), job: Number(selectedJob),
            candidate_name: item.candidate_name || item.filename || item.original_filename || "Uploaded candidate",
            candidate_email: item.candidate_email || "", target_role: selectedJobDetails?.title || "Selected job",
            department: selectedJobDetails?.department || "", experience: "—", ats_score: null,
            stage: "applied" as ApplicationStatus, applied_at: new Date().toISOString(), resume_id: null,
            resume_name: item.filename || item.original_filename || "Resume.pdf",
            resume_url: item.resume_url || item.file_url, source: "uploaded" as const,
          }));
        if (!candidates.length) throw new Error("The manual upload endpoint did not return saved candidate IDs and resume URLs.");
        setUploadedManualCandidates(candidates);
        setUploadResults(candidates.map((candidate) => ({ id: candidate.manual_resume_id, filename: candidate.resume_name, status: "uploaded" })));
        setUploadSummary(`${candidates.length} resume(s) uploaded. No AI screening was run. HR will review and score each resume manually.`);
        setUploadFiles([]);
        setManualQueue(candidates); setManualIndex(0); setManualSavedIds([]); setManualError("");
        setManualScores({ technical_skills: 5, relevant_experience: 5, projects: 5, education: 5, communication: 5, overall_suitability: 5 });
        setManualStrengths(""); setManualWeaknesses(""); setManualNotes(""); setManualRecommendation("under_review");
        setUploadModalOpen(false); setManualOpen(true);
      }
    } catch (err: unknown) {
      setUploadError(getErrorMessage(err, "Unable to upload resumes for manual review. Please check the manual-resumes API endpoint."));
    } finally {
      setUploadingResumes(false);
    }
  };

  // -------------------------------------------------------
  // LOAD JOBS AND APPLICATIONS
  // -------------------------------------------------------

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [jobsResponse, applicationsResponse, aiResumesResponse] = await Promise.all([
        api.get("/recruitment/hr/jobs/"),
        api.get("/recruitment/hr/applications/"),
        api.get("/recruitment/hr/manual-resume-screening/"),
      ]);

      const jobsData: Job[] = Array.isArray(jobsResponse.data)
        ? jobsResponse.data
        : jobsResponse.data?.results ?? [];

      const applicationsData = Array.isArray(applicationsResponse.data)
        ? applicationsResponse.data
        : applicationsResponse.data?.results ?? [];

      const normalizedApplications: CandidateApplication[] =
        applicationsData.map((application: any) => ({
          id: application.id,
          candidate_id:
            application.candidate_id ?? application.employee ?? 0,
          job: application.job,
          candidate_name:
            application.candidate_name || "Unknown Candidate",
          candidate_email: application.candidate_email || "",
          target_role: application.job_title || "Untitled Job",
          department: application.department || "",
          experience: application.experience || "—",
          ats_score:
            application.ats_score === null ||
            application.ats_score === undefined
              ? null
              : Number(application.ats_score),
          stage: normalizeStatus(application.status || "applied"),
          applied_at: application.applied_at || "",
          resume_id: application.resume ?? null,
          resume_name:
            application.resume_name &&
            application.resume_name !== "Resume unavailable"
              ? application.resume_name
              : null,
          resume_url: application.resume_url || null,
          screened_at: application.screened_at || null,
        }));

      const aiResumeData = Array.isArray(aiResumesResponse.data)
        ? aiResumesResponse.data
        : aiResumesResponse.data?.results ?? [];

      setJobs(jobsData);
      setApplications(normalizedApplications);
      setAiUploadedResumes(aiResumeData);
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          "Unable to load resume screening data. Please check your connection and try again."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // -------------------------------------------------------
  // FILTER APPLICATIONS
  // -------------------------------------------------------

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesJob =
        selectedJob === "all" ||
        String(application.job) === selectedJob;

      const matchesSearch =
        !query ||
        application.candidate_name.toLowerCase().includes(query) ||
        application.candidate_email.toLowerCase().includes(query) ||
        application.target_role.toLowerCase().includes(query) ||
        (application.resume_name || "").toLowerCase().includes(query);

      return matchesJob && matchesSearch;
    });
  }, [applications, search, selectedJob]);

  const screenedCount = filteredApplications.filter(
    (application) => application.ats_score !== null
  ).length;

  const pendingCount = filteredApplications.length - screenedCount;

  const selectedJobDetails =
    selectedJob === "all"
      ? null
      : jobs.find((job) => String(job.id) === selectedJob);

  // Ranking is intentionally limited to one selected job.
  // Unscreened applications are excluded rather than assigned a zero score.
  const rankedCandidates = useMemo(() => {
    if (selectedJob === "all") return [];

    return applications
      .filter(
        (application) =>
          String(application.job) === selectedJob &&
          application.ats_score !== null &&
          Number.isFinite(application.ats_score)
      )
      .sort((a, b) => {
        const scoreDifference = (b.ats_score ?? 0) - (a.ats_score ?? 0);
        if (scoreDifference !== 0) return scoreDifference;
        return new Date(a.applied_at).getTime() - new Date(b.applied_at).getTime();
      });
  }, [applications, selectedJob]);

  const topCandidates = rankedCandidates.slice(0, 3);

  const toggleCompareCandidate = (applicationId: number) => {
    setSelectedCompareIds((previous) => {
      if (previous.includes(applicationId)) {
        return previous.filter((id) => id !== applicationId);
      }
      if (previous.length >= 3) return previous;
      return [...previous, applicationId];
    });
  };

  const openCandidateComparison = async () => {
    if (selectedJob === "all" || selectedCompareIds.length < 2) return;

    setComparisonOpen(true);
    setComparisonLoading(true);
    setComparisonError("");
    setComparisonReports([]);

    try {
      const selectedApplications = rankedCandidates.filter((application) =>
        selectedCompareIds.includes(application.id)
      );

      const responses = await Promise.all(
        selectedApplications.map((application) =>
          api.get(`/recruitment/hr/applications/${application.id}/`)
        )
      );

      const reports: ScreeningReport[] = responses.map((response, index) => {
        const data = response.data || {};
        const application = selectedApplications[index];

        return {
          id: data.id ?? application.id,
          candidate_name: data.candidate_name || application.candidate_name,
          candidate_email: data.candidate_email || application.candidate_email,
          job_title: data.job_title || application.target_role,
          ats_score:
            data.ats_score === null || data.ats_score === undefined
              ? application.ats_score
              : Number(data.ats_score),
          matched_skills: toStringArray(data.matched_skills),
          missing_skills: toStringArray(data.missing_skills),
          strengths: toStringArray(data.strengths),
          weaknesses: toStringArray(data.weaknesses),
          recommendations: toStringArray(
            data.recommendations || data.suggestions
          ),
          ai_feedback: data.ai_feedback || data.screening_feedback || "",
          screened_at: data.screened_at || application.screened_at || "",
        };
      });

      setComparisonReports(reports);
    } catch (err: unknown) {
      setComparisonError(
        getErrorMessage(err, "Unable to load candidate comparison. Please try again.")
      );
    } finally {
      setComparisonLoading(false);
    }
  };

  const closeCandidateComparison = () => {
    setComparisonOpen(false);
    setComparisonReports([]);
    setComparisonError("");
  };

  // -------------------------------------------------------
  // CANDIDATE STATUS MANAGEMENT
  // -------------------------------------------------------

  const visibleApplicationIds = filteredApplications.map(
    (application) => application.id
  );

  const allVisibleSelected =
    visibleApplicationIds.length > 0 &&
    visibleApplicationIds.every((id) => selectedIds.includes(id));

  const toggleApplicationSelection = (applicationId: number) => {
    setSelectedIds((previous) =>
      previous.includes(applicationId)
        ? previous.filter((id) => id !== applicationId)
        : [...previous, applicationId]
    );
  };

  const toggleVisibleSelection = () => {
    setSelectedIds((previous) => {
      if (allVisibleSelected) {
        return previous.filter((id) => !visibleApplicationIds.includes(id));
      }
      return Array.from(new Set([...previous, ...visibleApplicationIds]));
    });
  };

  const updateApplicationStatus = async (
    applicationId: number,
    newStatus: ApplicationStatus
  ) => {
    if (statusUpdatingIds.includes(applicationId)) return;

    setStatusMessage("");
    setStatusUpdatingIds((previous) => [...previous, applicationId]);

    try {
      await api.patch(
        `/recruitment/hr/applications/${applicationId}/status/`,
        { status: newStatus }
      );

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? { ...application, stage: newStatus }
            : application
        )
      );
      setStatusMessage("Candidate status updated successfully.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to update candidate status."));
    } finally {
      setStatusUpdatingIds((previous) =>
        previous.filter((id) => id !== applicationId)
      );
    }
  };

  const updateBulkApplicationStatus = async () => {
    if (!selectedIds.length || bulkLoading) return;

    setBulkLoading(true);
    setError("");
    setStatusMessage("");

    try {
      await api.patch("/recruitment/hr/applications/bulk-status/", {
        application_ids: selectedIds,
        status: bulkStatus,
      });

      const updatedIds = [...selectedIds];
      setApplications((previous) =>
        previous.map((application) =>
          updatedIds.includes(application.id)
            ? { ...application, stage: bulkStatus }
            : application
        )
      );
      setSelectedIds([]);
      setStatusMessage(
        `${updatedIds.length} candidate${updatedIds.length === 1 ? "" : "s"} updated to ${stageLabels[bulkStatus]}.`
      );
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Unable to update the selected applications.")
      );
    } finally {
      setBulkLoading(false);
    }
  };

  // -------------------------------------------------------
  // SCREEN OR RESCREEN APPLICATION
  // -------------------------------------------------------

  const runScreening = async (application: CandidateApplication) => {
    if (screeningIds.includes(application.id)) return;

    if (!application.resume_id) {
      setScreeningErrors((previous) => ({
        ...previous,
        [application.id]: "No resume is attached to this application.",
      }));
      return;
    }

    setScreeningErrors((previous) => ({
      ...previous,
      [application.id]: "",
    }));

    setScreeningSuccess("");

    setScreeningIds((previous) => [
      ...previous,
      application.id,
    ]);

    try {
      await api.post(
        `/recruitment/hr/applications/${application.id}/screen/`
      );

      setScreeningSuccess(
        `Screening completed successfully for ${application.candidate_name}.`
      );

      await loadData();
    } catch (err: unknown) {
      setScreeningErrors((previous) => ({
        ...previous,
        [application.id]: getErrorMessage(
          err,
          "Screening failed. Please try again."
        ),
      }));
    } finally {
      setScreeningIds((previous) =>
        previous.filter((id) => id !== application.id)
      );
    }
  };

  // -------------------------------------------------------
  // LOAD DETAILED AI REPORT
  // -------------------------------------------------------

  const openScreeningReport = async (
    application: CandidateApplication
  ) => {
    setSelectedApplication(application);
    setScreeningReport(null);
    setReportError("");
    setReportLoading(true);

    try {
      const response = await api.get(
        `/recruitment/hr/applications/${application.id}/`
      );

      const data = response.data || {};

      setScreeningReport({
        id: data.id ?? application.id,
        candidate_name:
          data.candidate_name || application.candidate_name,
        candidate_email:
          data.candidate_email || application.candidate_email,
        job_title:
          data.job_title || application.target_role,
        ats_score:
          data.ats_score === null ||
          data.ats_score === undefined
            ? application.ats_score
            : Number(data.ats_score),
        matched_skills: toStringArray(data.matched_skills),
        missing_skills: toStringArray(data.missing_skills),
        strengths: toStringArray(data.strengths),
        weaknesses: toStringArray(data.weaknesses),
        recommendations: toStringArray(
          data.recommendations || data.suggestions
        ),
        ai_feedback:
          data.ai_feedback || data.screening_feedback || "",
        screened_at:
          data.screened_at || application.screened_at || "",
      });
    } catch (err: unknown) {
      setReportError(
        getErrorMessage(
          err,
          "Unable to load the AI screening report. Please try again."
        )
      );
    } finally {
      setReportLoading(false);
    }
  };

  const closeReport = () => {
    setSelectedApplication(null);
    setScreeningReport(null);
    setReportError("");
  };

  return (
    <main className="mx-auto w-full max-w-[1500px] px-5 py-5 sm:px-7 lg:px-9">

      {/* PAGE HEADER */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold text-[#284365]">
            Resume Screening
          </h1>

          <p className="mt-1 text-[10px] text-[#91a0b3]">
            Review applications and resumes submitted for your job openings.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-[#e3eaf3] bg-white px-3 text-[10px] font-medium text-[#60728d] transition hover:bg-[#f8faff] disabled:opacity-60"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-[#f2dada] bg-[#fff7f7] p-3 text-[11px] text-[#bd5555]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* SCREENING SUCCESS MESSAGE */}

      {screeningSuccess && (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-[#d7eee1] bg-[#f2faf5] p-3 text-[11px] text-[#328b67]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <span>{screeningSuccess}</span>

          <button
            type="button"
            onClick={() => setScreeningSuccess("")}
            className="ml-auto"
            aria-label="Dismiss message"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-[#d7eee1] bg-[#f2faf5] p-3 text-[11px] text-[#328b67]">
          <CheckCircle2 size={14} />
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage("")}
            className="ml-auto"
            aria-label="Dismiss status message"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* JOB SELECTION */}

      <section className="mb-5 rounded-lg border border-[#e3eaf3] bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#f0f5fc] text-[#6684ad]">
            <BriefcaseBusiness size={16} />
          </div>

          <div>
            <h2 className="text-[12px] font-semibold text-[#284365]">
              Job Selection
            </h2>

            <p className="mt-0.5 text-[9px] text-[#91a0b3]">
              Select a job to view its applicants.
            </p>
          </div>
        </div>

        <select
          value={selectedJob}
          onChange={(event) => setSelectedJob(event.target.value)}
          className="h-10 w-full max-w-[600px] rounded-md border border-[#e3eaf3] bg-white px-3 text-[11px] text-[#60728d] outline-none focus:border-[#8aabe0]"
        >
          <option value="all">All job openings</option>

          {jobs.map((job) => (
            <option key={job.id} value={String(job.id)}>
              {job.title} · {job.status}
            </option>
          ))}
        </select>

        {selectedJobDetails && (
          <p className="mt-2 text-[10px] text-[#91a0b3]">
            {selectedJobDetails.department} · {selectedJobDetails.status}
          </p>
        )}
      </section>

      {/* RESUME ANALYZER WORKSPACE - VISIBLE ENTRY POINTS */}
      <section className="mb-5 rounded-lg border border-[#dfe8f4] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3ff] text-[#3976cb]">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-[13px] font-semibold text-[#284365]">Resume Analyzer</h2>
              <p className="mt-1 max-w-[680px] text-[10px] leading-5 text-[#8192a9]">
                Analyze candidate resumes against a selected job using AI, or review resumes yourself with the separate manual HR evaluation workflow.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#f2f6fc] px-2.5 py-1 text-[9px] font-medium text-[#6684ad]">
            {selectedJobDetails?.title || "Select a job to begin"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={selectedJob === "all" || uploadingResumes || jobs.length === 0}
            onClick={() => { setUploadError(""); setUploadFiles([]); setUploadResults([]); setUploadSummary(""); setUploadMode("ai"); setUploadModalOpen(true); }}
            className="flex min-h-[76px] items-center gap-3 rounded-lg border border-[#d9e5f7] bg-[#f7faff] px-4 py-3 text-left transition hover:border-[#9bb8e4] hover:bg-[#f0f5ff] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#e8f0ff] text-[#3976cb]"><FileSearch size={17}/></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-[#315f9f]">AI Resume Analyzer</span>
              <span className="mt-1 block text-[9px] leading-4 text-[#8192a9]">Upload PDFs for Groq ATS scoring, skill matching and recommendations.</span>
            </span>
            <ChevronRight size={15} className="shrink-0 text-[#6684ad]"/>
          </button>
          <button
            type="button"
            disabled={selectedJob === "all" || uploadingResumes || jobs.length === 0}
            onClick={() => { setUploadError(""); setUploadFiles([]); setUploadResults([]); setUploadSummary(""); setUploadMode("manual"); setUploadModalOpen(true); }}
            className="flex min-h-[76px] items-center gap-3 rounded-lg border border-[#dcebe3] bg-[#f8fcf9] px-4 py-3 text-left transition hover:border-[#a9d2ba] hover:bg-[#f1faf4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#e9f6ee] text-[#328b67]"><ClipboardList size={17}/></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-[#328b67]">Manual HR Evaluation</span>
              <span className="mt-1 block text-[9px] leading-4 text-[#8192a9]">Open each PDF, enter HR scores and save your own recommendation. No AI scoring.</span>
            </span>
            <ChevronRight size={15} className="shrink-0 text-[#6684ad]"/>
          </button>
        </div>
        {selectedJob === "all" && <p className="mt-2 text-[9px] text-[#b98532]">Select one job above to enable resume analysis and manual review.</p>}
      </section>

      {/* STATISTICS */}

      <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#e3eaf3] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-[#8192a9]">
              Total Applications
            </p>
            <Users size={16} className="text-[#6684ad]" />
          </div>

          <p className="mt-2 text-[22px] font-semibold text-[#284365]">
            {loading ? "—" : filteredApplications.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#e3eaf3] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-[#8192a9]">
              AI Screened
            </p>
            <CheckCircle2 size={16} className="text-[#328b67]" />
          </div>

          <p className="mt-2 text-[22px] font-semibold text-[#328b67]">
            {loading ? "—" : screenedCount}
          </p>
        </div>

        <div className="rounded-lg border border-[#e3eaf3] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-[#8192a9]">
              Awaiting Screening
            </p>
            <Clock3 size={16} className="text-[#b98532]" />
          </div>

          <p className="mt-2 text-[22px] font-semibold text-[#b98532]">
            {loading ? "—" : pendingCount}
          </p>
        </div>
      </section>

      {/* CANDIDATE RANKING - INDIVIDUAL JOBS ONLY */}

      {selectedJob !== "all" && (
        <section className="mb-5 overflow-hidden rounded-lg border border-[#e3eaf3] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f6] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#f0f5fc] text-[#6684ad]">
                <Award size={16} />
              </div>
              <div>
                <h2 className="text-[12px] font-semibold text-[#284365]">
                  Candidate Ranking
                </h2>
                <p className="mt-0.5 text-[9px] text-[#91a0b3]">
                  Ranked by ATS score for {selectedJobDetails?.title || "this job"}.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openCandidateComparison}
              disabled={selectedCompareIds.length < 2 || comparisonLoading}
              className="inline-flex h-8 items-center gap-2 rounded-md border border-[#dce6f3] bg-white px-3 text-[10px] font-medium text-[#3976cb] transition hover:bg-[#f3f7fd] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Users size={13} />
              Compare Selected ({selectedCompareIds.length}/3)
            </button>
          </div>

          {rankedCandidates.length === 0 ? (
            <div className="px-5 py-7 text-center">
              <p className="text-[11px] font-medium text-[#526782]">
                No screened candidates yet
              </p>
              <p className="mt-1 text-[10px] text-[#91a0b3]">
                Screen applicants for this job to generate their ranking.
              </p>
            </div>
          ) : (
            <div className="p-4 sm:p-5">
              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {topCandidates.map((candidate, index) => (
                  <div
                    key={candidate.id}
                    className={`rounded-lg border p-3 ${
                      index === 0
                        ? "border-[#d7eee1] bg-[#f5fbf7]"
                        : "border-[#e8edf4] bg-[#fbfcfe]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-semibold uppercase tracking-wide text-[#8192a9]">
                        Rank #{index + 1}
                      </span>
                      {index === 0 && (
                        <Award size={14} className="text-[#328b67]" />
                      )}
                    </div>
                    <p className="mt-2 truncate text-[11px] font-semibold text-[#284365]">
                      {candidate.candidate_name}
                    </p>
                    <p className="mt-1 text-[9px] text-[#91a0b3]">
                      {candidate.candidate_email}
                    </p>
                    <p className="mt-2 text-[18px] font-semibold text-[#328b67]">
                      {candidate.ats_score}%
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#edf1f6] pt-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold text-[#526782]">
                    Compare candidates
                  </p>
                  <p className="text-[9px] text-[#91a0b3]">
                    Select 2 or 3 screened candidates
                  </p>
                </div>

                <div className="max-h-[190px] divide-y divide-[#edf1f6] overflow-y-auto">
                  {rankedCandidates.map((candidate, index) => {
                    const checked = selectedCompareIds.includes(candidate.id);
                    const limitReached = selectedCompareIds.length >= 3 && !checked;

                    return (
                      <label
                        key={candidate.id}
                        className="flex cursor-pointer items-center gap-3 py-2.5"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={limitReached}
                          onChange={() => toggleCompareCandidate(candidate.id)}
                          className="h-3.5 w-3.5 rounded border-[#cbd7e5] accent-[#3976cb] disabled:cursor-not-allowed"
                        />
                        <span className="w-8 text-[9px] font-semibold text-[#8192a9]">
                          #{index + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-[#526782]">
                          {candidate.candidate_name}
                        </span>
                        <span className="text-[10px] font-semibold text-[#328b67]">
                          {candidate.ats_score}%
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* AI ANALYZED EXTERNAL RESUMES */}
      <section className="mb-5 overflow-hidden rounded-lg border border-[#e3eaf3] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f6] px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <FileSearch size={16} className="text-[#6684ad]" />
            <div>
              <h2 className="text-[12px] font-semibold text-[#284365]">AI Analyzed Resumes</h2>
              <p className="mt-0.5 text-[9px] text-[#91a0b3]">Resumes uploaded directly by HR and analyzed against the selected job using Groq.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              setAiListLoading(true);
              try {
                const response = await api.get("/recruitment/hr/manual-resume-screening/");
                const data = Array.isArray(response.data) ? response.data : response.data?.results ?? [];
                setAiUploadedResumes(data);
              } catch (err) {
                setError(getErrorMessage(err, "Unable to refresh AI analyzed resumes."));
              } finally {
                setAiListLoading(false);
              }
            }}
            disabled={aiListLoading}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#e3eaf3] bg-white px-3 text-[10px] font-medium text-[#60728d] hover:bg-[#f8faff] disabled:opacity-50"
          >
            <RefreshCw size={11} className={aiListLoading ? "animate-spin" : ""} />
            Refresh list
          </button>
        </div>

        {aiUploadedResumes.length === 0 ? (
          <EmptyState
            title="No AI analyzed resumes yet"
            description="Upload PDF resumes through AI Resume Analyzer. Successfully saved analyses will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#edf1f6] bg-[#fafbfd]">
                  {["Resume", "Job", "ATS Score", "Status", "Analysis", "Uploaded"].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-4 py-3 text-[9px] font-semibold uppercase tracking-[0.06em] text-[#8797ad]">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {aiUploadedResumes
                  .filter((resume) => selectedJob === "all" || String(resume.job) === selectedJob)
                  .map((resume) => (
                    <tr key={resume.id} className="border-b border-[#edf1f6] last:border-0 hover:bg-[#fbfcfe]">
                      <td className="px-4 py-3">
                        <p className="max-w-[230px] truncate text-[10px] font-semibold text-[#284365]">{resume.filename}</p>
                        <p className="mt-1 text-[9px] text-[#91a0b3]">HR uploaded PDF</p>
                      </td>
                      <td className="px-4 py-3 text-[10px] text-[#60728d]">{resume.job_title}</td>
                      <td className="px-4 py-3">
                        {resume.ats_score === null ? <span className="text-[10px] text-[#91a0b3]">—</span> : <span className="text-[11px] font-semibold text-[#328b67]">{resume.ats_score}%</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-1 text-[9px] font-medium ${resume.status === "completed" ? "bg-[#eaf7f0] text-[#328b67]" : "bg-[#fff0f0] text-[#cf6262]"}`}>{resume.status === "completed" ? "Analyzed" : "Failed"}</span>
                      </td>
                      <td className="max-w-[300px] px-4 py-3">
                        {resume.status === "completed" ? (
                          <div className="space-y-1.5">
                            <p className="text-[9px] leading-4 text-[#60728d]">{resume.ai_feedback || "Analysis completed."}</p>
                            <p className="text-[9px] text-[#328b67]">Matched: {toStringArray(resume.matched_skills).join(", ") || "—"}</p>
                            <p className="text-[9px] text-[#bd7777]">Missing: {toStringArray(resume.missing_skills).join(", ") || "—"}</p>
                          </div>
                        ) : (
                          <p className="text-[9px] text-[#bd5555]">{resume.error_message || "Analysis failed."}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className="text-[9px] text-[#8192a9]">{formatDate(resume.created_at)}</span>
                          {resume.resume_url && (
                            <a href={resume.resume_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[9px] font-medium text-[#2463eb] hover:underline">
                              <Eye size={10} /> View resume
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* APPLICANT RESUMES */}

      <section className="overflow-hidden rounded-lg border border-[#e3eaf3] bg-white">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f6] px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#6684ad]" />

            <div>
              <h2 className="text-[12px] font-semibold text-[#284365]">
                Applicant Resumes
              </h2>

              <p className="mt-0.5 text-[9px] text-[#91a0b3]">
                Resumes submitted by candidates for your job openings.
              </p>
            </div>
          </div>

          <div className="relative">
            <Search
              size={12}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#91a0b3]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search applicants..."
              aria-label="Search applicants"
              className="h-8 w-[190px] rounded-md border border-[#e3eaf3] bg-white pl-8 pr-2 text-[10px] outline-none focus:border-[#8aabe0]"
            />
          </div>
        </div>

        {/* BULK CANDIDATE ACTIONS */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f6] bg-[#fbfcfe] px-4 py-3">
          <p className="text-[10px] text-[#60728d]">
            {selectedIds.length
              ? `${selectedIds.length} candidate${selectedIds.length === 1 ? "" : "s"} selected`
              : "Select candidates to update their application status."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(event) =>
                setBulkStatus(event.target.value as ApplicationStatus)
              }
              disabled={selectedIds.length === 0 || bulkLoading}
              aria-label="Bulk application status"
              className="h-8 rounded-md border border-[#e3eaf3] bg-white px-2 text-[10px] text-[#60728d] outline-none focus:border-[#8aabe0] disabled:opacity-50"
            >
              {Object.entries(stageLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={openManualEvaluation}
              disabled={selectedIds.length === 0 || bulkLoading}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#dce6f3] bg-white px-3 text-[10px] font-medium text-[#3976cb] transition hover:bg-[#f3f7fd] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ClipboardList size={12} />
              Score Selected ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={updateBulkApplicationStatus}
              disabled={selectedIds.length === 0 || bulkLoading}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#dce6f3] bg-white px-3 text-[10px] font-medium text-[#3976cb] transition hover:bg-[#f3f7fd] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {bulkLoading ? (
                <RefreshCw size={11} className="animate-spin" />
              ) : (
                <CheckCircle2 size={12} />
              )}
              {bulkLoading ? "Updating..." : "Update Selected"}
            </button>
          </div>
        </div>

        {/* TABLE */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">

            <thead>
              <tr className="border-b border-[#edf1f6] bg-[#fafbfd]">
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleVisibleSelection}
                    aria-label="Select all visible candidates"
                    className="h-3.5 w-3.5 rounded border-[#cbd7e5] accent-[#3976cb]"
                  />
                </th>
                {[
                  "Candidate",
                  "Applied For",
                  "Experience",
                  "Resume",
                  "ATS Score",
                  "Application Date",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-3.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-[#8797ad]"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title="Loading applications"
                      description="Fetching job applications and submitted resumes."
                    />
                  </td>
                </tr>
              ) : filteredApplications.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title="No applications found"
                      description={
                        applications.length === 0
                          ? "Applications submitted by employees will appear here."
                          : "No applicants match your current job selection or search."
                      }
                    />
                  </td>
                </tr>
              ) : (
                filteredApplications.map((application) => {
                  const isScreening = screeningIds.includes(application.id);
                  const hasScore = application.ats_score !== null;
                  const rowError = screeningErrors[application.id];

                  return (
                    <tr
                      key={application.id}
                      className="border-b border-[#edf1f6] last:border-0 hover:bg-[#fbfcfe]"
                    >

                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(application.id)}
                          onChange={() => toggleApplicationSelection(application.id)}
                          aria-label={`Select ${application.candidate_name}`}
                          className="h-3.5 w-3.5 rounded border-[#cbd7e5] accent-[#3976cb]"
                        />
                      </td>

                      {/* CANDIDATE */}

                      <td className="px-4 py-3.5">
                        <p className="text-[10px] font-semibold text-[#284365]">
                          {application.candidate_name}
                        </p>

                        <p className="mt-1 text-[9px] text-[#91a0b3]">
                          {application.candidate_email}
                        </p>
                      </td>

                      {/* JOB */}

                      <td className="px-4 py-3.5 text-[10px] text-[#60728d]">
                        {application.target_role}
                      </td>

                      {/* EXPERIENCE */}

                      <td className="px-4 py-3.5 text-[10px] text-[#60728d]">
                        {application.experience}
                      </td>

                      {/* RESUME */}

                      <td className="px-4 py-3.5">
                        {application.resume_url ? (
                          <a
                            href={application.resume_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex max-w-[180px] items-center gap-1.5 text-[10px] font-medium text-[#2463eb] hover:underline"
                            title={application.resume_name || "View resume"}
                          >
                            <FileText size={13} className="shrink-0" />

                            <span className="truncate">
                              {application.resume_name || "View Resume"}
                            </span>

                            <Download size={12} className="shrink-0" />
                          </a>
                        ) : (
                          <span className="text-[10px] text-[#a0adbd]">
                            Not available
                          </span>
                        )}
                      </td>

                      {/* ATS SCORE + SCREENING ACTIONS */}

                      <td className="px-4 py-3.5">
                        <div className="flex min-w-[190px] items-center gap-2">

                          {hasScore ? (
                            <>
                              <span className="shrink-0 text-[10px] font-semibold text-[#328b67]">
                                {application.ats_score}%
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  openScreeningReport(application)
                                }
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e3eaf3] bg-white px-2 text-[9px] font-medium text-[#3976cb] transition hover:bg-[#f3f7fd]"
                              >
                                <Eye size={11} />
                                View Report
                              </button>

                              <button
                                type="button"
                                disabled={isScreening}
                                onClick={() => runScreening(application)}
                                title="Rescreen resume"
                                aria-label={`Rescreen ${application.candidate_name}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#e3eaf3] bg-white text-[#6684ad] transition hover:bg-[#f3f7fd] disabled:opacity-50"
                              >
                                <RefreshCw
                                  size={12}
                                  className={
                                    isScreening ? "animate-spin" : ""
                                  }
                                />
                              </button>
                            </>
                          ) : (
                            <>
                              <span className="shrink-0 text-[9px] text-[#a0adbd]">
                                Not screened
                              </span>

                              <button
                                type="button"
                                disabled={
                                  isScreening || !application.resume_id
                                }
                                onClick={() => runScreening(application)}
                                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#dce6f3] bg-white px-2.5 text-[9px] font-medium text-[#3976cb] transition hover:bg-[#f3f7fd] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isScreening ? (
                                  <>
                                    <RefreshCw
                                      size={11}
                                      className="animate-spin"
                                    />
                                    Screening
                                  </>
                                ) : (
                                  <>
                                    <Play size={11} />
                                    Screen
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>

                        {rowError && (
                          <p className="mt-1 max-w-[220px] text-[9px] leading-4 text-[#c35c5c]">
                            {rowError}
                          </p>
                        )}
                      </td>

                      {/* APPLICATION DATE */}

                      <td className="whitespace-nowrap px-4 py-3.5 text-[10px] text-[#60728d]">
                        {formatDate(application.applied_at)}
                      </td>

                      {/* STATUS */}

                      <td className="px-4 py-3.5">
                        <select
                          value={application.stage}
                          onChange={(event) =>
                            updateApplicationStatus(
                              application.id,
                              event.target.value as ApplicationStatus
                            )
                          }
                          disabled={statusUpdatingIds.includes(application.id)}
                          aria-label={`Update status for ${application.candidate_name}`}
                          className={`h-7 max-w-[135px] rounded-full border-0 px-2.5 text-[9px] font-medium outline-none ring-1 ring-inset ring-transparent focus:ring-[#8aabe0] disabled:opacity-50 ${getStageStyle(application.stage)}`}
                        >
                          {Object.entries(stageLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                        {statusUpdatingIds.includes(application.id) && (
                          <RefreshCw
                            size={10}
                            className="ml-1 inline animate-spin text-[#6684ad]"
                          />
                        )}
                      </td>

                    </tr>
                  );
                })
              )}

            </tbody>
          </table>
        </div>

        {/* FOOTER */}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f6] bg-[#fafbfd] px-4 py-3">

          <p className="text-[10px] text-[#8192a9]">
            Showing {loading ? "—" : filteredApplications.length} application
            {filteredApplications.length === 1 ? "" : "s"}
          </p>

          <p className="text-[9px] text-[#a0adbd]">
            Select an ATS score to view its AI screening report.
          </p>

        </div>

      </section>

      {/* AI SCREENING REPORT MODAL */}

      {selectedApplication && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#172b45]/40 p-3 sm:p-5"
          onClick={closeReport}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="screening-report-title"
            className="flex max-h-[92vh] w-full max-w-[850px] flex-col overflow-hidden rounded-xl border border-[#e3eaf3] bg-[#f8faff] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-[#e8edf4] bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eff4fc] text-[#6684ad]">
                  <Sparkles size={18} />
                </div>

                <div>
                  <h2
                    id="screening-report-title"
                    className="text-[14px] font-semibold text-[#284365]"
                  >
                    AI Screening Report
                  </h2>

                  <p className="mt-0.5 text-[10px] text-[#91a0b3]">
                    Candidate resume evaluation
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeReport}
                aria-label="Close screening report"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#8192a9] hover:bg-[#f1f4f8] hover:text-[#284365]"
              >
                <X size={17} />
              </button>
            </div>

            {/* MODAL BODY */}

            <div className="overflow-y-auto p-4 sm:p-5">

              {reportLoading ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-3">
                  <RefreshCw
                    size={24}
                    className="animate-spin text-[#6684ad]"
                  />

                  <p className="text-[11px] text-[#8192a9]">
                    Loading AI screening report...
                  </p>
                </div>
              ) : reportError ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                  <AlertCircle
                    size={25}
                    className="mb-3 text-[#cf6262]"
                  />

                  <p className="text-[12px] font-semibold text-[#526782]">
                    Unable to load report
                  </p>

                  <p className="mt-2 max-w-[360px] text-[10px] leading-5 text-[#91a0b3]">
                    {reportError}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      openScreeningReport(selectedApplication)
                    }
                    className="mt-4 rounded-md border border-[#dce6f3] bg-white px-4 py-2 text-[10px] font-medium text-[#3976cb] hover:bg-[#f5f8fd]"
                  >
                    Try Again
                  </button>
                </div>
              ) : screeningReport ? (
                <div className="space-y-4">

                  {/* CANDIDATE INFORMATION */}

                  <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#e3eaf3] bg-white p-4">
                    <div>
                      <h3 className="text-[13px] font-semibold text-[#284365]">
                        {screeningReport.candidate_name}
                      </h3>

                      <p className="mt-1 text-[10px] text-[#8192a9]">
                        {screeningReport.candidate_email}
                      </p>

                      <p className="mt-2 text-[10px] text-[#60728d]">
                        Applied for:{" "}
                        <span className="font-semibold">
                          {screeningReport.job_title}
                        </span>
                      </p>
                    </div>

                    <div className="min-w-[115px] rounded-lg bg-[#f1f8f4] px-5 py-3 text-center">
                      <p className="text-[9px] font-medium uppercase tracking-wide text-[#6d9a83]">
                        ATS Score
                      </p>

                      <p className="mt-1 text-[27px] font-semibold text-[#328b67]">
                        {screeningReport.ats_score ?? "—"}
                        {screeningReport.ats_score !== null ? "%" : ""}
                      </p>
                    </div>
                  </section>

                  {/* SCREENING INFORMATION */}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#91a0b3]">
                    <span>
                      <CheckCircle2
                        size={11}
                        className="mr-1 inline text-[#328b67]"
                      />
                      AI screening completed
                    </span>

                    <span>
                      Screened on: {formatDate(screeningReport.screened_at)}
                    </span>
                  </div>

                  {/* SKILLS */}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ReportSection
                      title="Matched Skills"
                      icon={<Target size={15} />}
                      items={screeningReport.matched_skills}
                      emptyText="No matched skills were returned in this report."
                      color="text-[#328b67]"
                    />

                    <ReportSection
                      title="Missing Skills"
                      icon={<AlertTriangle size={15} />}
                      items={screeningReport.missing_skills}
                      emptyText="No missing skills were returned in this report."
                      color="text-[#b98532]"
                    />
                  </div>

                  {/* STRENGTHS AND WEAKNESSES */}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ReportSection
                      title="Strengths"
                      icon={<Award size={15} />}
                      items={screeningReport.strengths}
                      emptyText="No strengths were returned in this report."
                      color="text-[#328b67]"
                    />

                    <ReportSection
                      title="Weaknesses"
                      icon={<AlertCircle size={15} />}
                      items={screeningReport.weaknesses}
                      emptyText="No weaknesses were returned in this report."
                      color="text-[#cf6262]"
                    />
                  </div>

                  {/* RECOMMENDATIONS */}

                  <ReportSection
                    title="AI Recommendations"
                    icon={<Lightbulb size={15} />}
                    items={screeningReport.recommendations}
                    emptyText="No recommendations were returned in this report."
                    color="text-[#b98532]"
                  />

                  {/* AI FEEDBACK */}

                  <section className="rounded-lg border border-[#e3eaf3] bg-white p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Sparkles size={15} className="text-[#6684ad]" />

                      <h3 className="text-[11px] font-semibold text-[#284365]">
                        AI Screening Feedback
                      </h3>
                    </div>

                    <p className="whitespace-pre-wrap text-[10px] leading-6 text-[#60728d]">
                      {screeningReport.ai_feedback ||
                        "No additional AI feedback is available for this application."}
                    </p>
                  </section>

                  <p className="text-[9px] leading-5 text-[#91a0b3]">
                    AI screening is intended to assist HR in reviewing
                    applications. Final hiring decisions should be made
                    through human evaluation.
                  </p>

                </div>
              ) : null}

            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end border-t border-[#e8edf4] bg-white px-5 py-3">
              <button
                type="button"
                onClick={closeReport}
                className="rounded-md border border-[#e3eaf3] bg-white px-4 py-2 text-[10px] font-medium text-[#60728d] hover:bg-[#f8faff]"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CANDIDATE COMPARISON MODAL */}

      {comparisonOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#172b45]/40 p-3 sm:p-5"
          onClick={closeCandidateComparison}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="candidate-comparison-title"
            className="flex max-h-[90vh] w-full max-w-[1050px] flex-col overflow-hidden rounded-xl border border-[#e3eaf3] bg-[#f8faff] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e8edf4] bg-white px-5 py-4">
              <div>
                <h2
                  id="candidate-comparison-title"
                  className="text-[14px] font-semibold text-[#284365]"
                >
                  Candidate Comparison
                </h2>
                <p className="mt-1 text-[10px] text-[#91a0b3]">
                  Comparing candidates for {selectedJobDetails?.title || "the selected job"}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCandidateComparison}
                aria-label="Close comparison"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#8192a9] hover:bg-[#f1f4f8]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="overflow-auto p-4 sm:p-5">
              {comparisonLoading ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center gap-3">
                  <RefreshCw size={23} className="animate-spin text-[#6684ad]" />
                  <p className="text-[11px] text-[#8192a9]">
                    Loading candidate comparison...
                  </p>
                </div>
              ) : comparisonError ? (
                <div className="rounded-lg border border-[#f2dada] bg-[#fff7f7] p-4 text-[10px] text-[#bd5555]">
                  {comparisonError}
                </div>
              ) : (
                <div className="min-w-[650px]">
                  <div
                    className="grid gap-3"
                    style={{
                      gridTemplateColumns: `repeat(${comparisonReports.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {comparisonReports.map((report, index) => (
                      <div
                        key={report.id}
                        className="rounded-lg border border-[#e3eaf3] bg-white p-3"
                      >
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-[#8192a9]">
                          Candidate {index + 1}
                        </p>
                        <p className="mt-2 truncate text-[11px] font-semibold text-[#284365]">
                          {report.candidate_name}
                        </p>
                        <p className="mt-1 truncate text-[9px] text-[#91a0b3]">
                          {report.candidate_email}
                        </p>
                        <p className="mt-3 text-[22px] font-semibold text-[#328b67]">
                          {report.ats_score ?? "—"}
                          {report.ats_score !== null ? "%" : ""}
                        </p>
                        <p className="text-[9px] text-[#91a0b3]">ATS score</p>
                      </div>
                    ))}
                  </div>

                  {([
                    ["Matched Skills", "matched_skills"],
                    ["Missing Skills", "missing_skills"],
                    ["Strengths", "strengths"],
                    ["Weaknesses", "weaknesses"],
                    ["Recommendations", "recommendations"],
                  ] as const).map(([label, key]) => (
                    <section
                      key={key}
                      className="mt-3 rounded-lg border border-[#e3eaf3] bg-white p-3"
                    >
                      <h3 className="mb-3 text-[10px] font-semibold text-[#284365]">
                        {label}
                      </h3>
                      <div
                        className="grid gap-3"
                        style={{
                          gridTemplateColumns: `repeat(${comparisonReports.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {comparisonReports.map((report) => {
                          const values = report[key];
                          return (
                            <div key={`${report.id}-${key}`}>
                              {values.length ? (
                                <ul className="space-y-1.5">
                                  {values.map((item, itemIndex) => (
                                    <li
                                      key={`${report.id}-${key}-${itemIndex}`}
                                      className="text-[9px] leading-4 text-[#60728d]"
                                    >
                                      • {item}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-[9px] text-[#a0adbd]">
                                  No information available
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-[#e8edf4] bg-white px-5 py-3">
              <button
                type="button"
                onClick={closeCandidateComparison}
                className="rounded-md border border-[#e3eaf3] bg-white px-4 py-2 text-[10px] font-medium text-[#60728d] hover:bg-[#f8faff]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HR EXTERNAL RESUME UPLOAD MODAL */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-[#172b45]/45 p-3 sm:p-5" onClick={() => !uploadingResumes && setUploadModalOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="resume-upload-title" className="flex max-h-[90vh] w-full max-w-[680px] flex-col overflow-hidden rounded-xl border border-[#e3eaf3] bg-[#f8faff] shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#e8edf4] bg-white px-5 py-4">
              <div>
                <h2 id="resume-upload-title" className="text-[14px] font-semibold text-[#284365]">Resume Analyzer & HR Review</h2>
                <p className="mt-1 text-[10px] text-[#91a0b3]">Selected job: {selectedJobDetails?.title || "Choose a job"}. Upload up to 10 PDF files, maximum 10 MB each.</p>
              </div>
              <button type="button" disabled={uploadingResumes} onClick={() => setUploadModalOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-md text-[#8192a9] hover:bg-[#f1f4f8]"><X size={17}/></button>
            </div>
            <div className="space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#e3eaf3] bg-white p-1">
                <button type="button" onClick={() => { setUploadMode("ai"); setUploadError(""); setUploadResults([]); setUploadSummary(""); }} className={`rounded-md px-3 py-2 text-[10px] font-semibold transition ${uploadMode === "ai" ? "bg-[#edf3ff] text-[#3976cb]" : "text-[#71839b] hover:bg-[#f8faff]"}`}>
                  <Sparkles size={12} className="mr-1 inline" /> AI Resume Analyzer
                </button>
                <button type="button" onClick={() => { setUploadMode("manual"); setUploadError(""); setUploadResults([]); setUploadSummary(""); }} className={`rounded-md px-3 py-2 text-[10px] font-semibold transition ${uploadMode === "manual" ? "bg-[#edf7f1] text-[#328b67]" : "text-[#71839b] hover:bg-[#f8faff]"}`}>
                  <ClipboardList size={12} className="mr-1 inline" /> Manual HR Evaluation
                </button>
              </div>
              <p className="rounded-md border border-[#e3eaf3] bg-white px-3 py-2 text-[10px] leading-5 text-[#71839b]">
                {uploadMode === "ai" ? "AI mode: Groq compares each resume with the selected job and saves ATS score, matched skills, missing skills, strengths, weaknesses and recommendations." : "Manual mode: resumes are stored for HR to open and assess. HR enters all six scores and the final recommendation. Groq is not used."}
              </p>
              <button type="button" onClick={() => uploadInputRef.current?.click()} disabled={uploadingResumes} className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#b8c9de] bg-white px-5 py-8 text-center hover:border-[#7fa3d3] hover:bg-[#fafdff] disabled:opacity-50">
                <FileText size={24} className="mb-2 text-[#6684ad]"/>
                <span className="text-[11px] font-semibold text-[#284365]">Choose PDF resumes</span>
                <span className="mt-1 text-[10px] text-[#91a0b3]">You can select multiple files at once</span>
              </button>
              <input ref={uploadInputRef} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(event) => { setUploadFiles(Array.from(event.target.files || [])); setUploadError(""); setUploadResults([]); setUploadSummary(""); event.currentTarget.value = ""; }}/>
              {uploadFiles.length > 0 && <div className="rounded-lg border border-[#e3eaf3] bg-white p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold text-[#526782]">Selected files ({uploadFiles.length})</span><button type="button" onClick={() => setUploadFiles([])} className="text-[10px] text-[#c05d5d] hover:underline">Clear all</button></div><ul className="space-y-1.5">{uploadFiles.map((file, index) => <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 text-[10px] text-[#60728d]"><span className="truncate">{file.name}</span><span className="shrink-0 text-[#91a0b3]">{(file.size / (1024 * 1024)).toFixed(2)} MB</span></li>)}</ul></div>}
              {uploadError && <p className="rounded-md border border-[#f2dada] bg-[#fff7f7] p-3 text-[10px] text-[#bd5555]">{uploadError}</p>}
              {uploadSummary && <p className="rounded-md border border-[#d7eee1] bg-[#f2faf5] p-3 text-[10px] font-medium text-[#328b67]">{uploadSummary}</p>}
              {uploadResults.length > 0 && <div className="space-y-2"><h3 className="text-[11px] font-semibold text-[#284365]">{uploadMode === "ai" ? "AI screening results" : "Uploaded resumes"}</h3>{uploadResults.map((item, index) => <div key={item.id || `${item.filename}-${index}`} className="rounded-lg border border-[#e3eaf3] bg-white p-3"><div className="flex items-center justify-between gap-3"><span className="truncate text-[10px] font-medium text-[#526782]">{item.filename || item.original_filename || "Resume.pdf"}</span><span className={`shrink-0 text-[10px] font-semibold ${item.status === "completed" || item.status === "uploaded" ? "text-[#328b67]" : "text-[#c05d5d]"}`}>{item.status === "completed" ? `${item.ats_score}/100` : item.status === "uploaded" ? "Ready for HR review" : "Failed"}</span></div>{item.status === "failed" ? <p className="mt-1 text-[10px] text-[#bd5555]">{item.error}</p> : uploadMode === "ai" ? <><p className="mt-1 text-[10px] text-[#71839b]">Matched: {(item.matched_skills || []).join(", ") || "—"}</p><p className="mt-1 text-[10px] text-[#71839b]">Missing: {(item.missing_skills || []).join(", ") || "—"}</p><p className="mt-1 text-[10px] text-[#71839b]">Strengths: {(item.strengths || []).join(", ") || "—"}</p><p className="mt-1 text-[10px] text-[#71839b]">Weaknesses: {(item.weaknesses || []).join(", ") || "—"}</p></> : null}</div>)}</div>}
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-[#e8edf4] bg-white px-5 py-3">
              <button type="button" disabled={uploadingResumes} onClick={() => setUploadModalOpen(false)} className="h-8 rounded-md border border-[#e3eaf3] px-4 text-[10px] font-medium text-[#60728d] hover:bg-[#f8faff]">Close</button>
              <button type="button" disabled={uploadingResumes || uploadFiles.length === 0 || selectedJob === "all"} onClick={submitResumeUploads} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#3976cb] px-4 text-[10px] font-medium text-white hover:bg-[#2f67b4] disabled:opacity-50">{uploadingResumes ? <RefreshCw size={12} className="animate-spin"/> : <FileSearch size={12}/>} {uploadingResumes ? (uploadMode === "ai" ? "Analyzing..." : "Uploading...") : (uploadMode === "ai" ? "Analyze Resumes" : "Upload for Manual Review")}</button>
            </div>
          </div>
        </div>
      )}

      {/* HR MANUAL BULK EVALUATION MODAL */}
      {manualOpen && currentManualCandidate && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#172b45]/45 p-3 sm:p-5" onClick={() => !manualSaving && setManualOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="manual-evaluation-title" className="flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-xl border border-[#e3eaf3] bg-[#f8faff] shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#e8edf4] bg-white px-5 py-4">
              <div>
                <h2 id="manual-evaluation-title" className="text-[14px] font-semibold text-[#284365]">Manual Resume Evaluation</h2>
                <p className="mt-1 text-[10px] text-[#91a0b3]">Candidate {manualIndex + 1} of {manualCandidates.length} · Each evaluation is saved separately.</p>
              </div>
              <button type="button" disabled={manualSaving} onClick={() => setManualOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-md text-[#8192a9] hover:bg-[#f1f4f8]"><X size={17}/></button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
              <div className="rounded-lg border border-[#e3eaf3] bg-white p-4">
                <p className="text-[12px] font-semibold text-[#284365]">{currentManualCandidate.candidate_name}</p>
                <p className="mt-1 text-[10px] text-[#8192a9]">{currentManualCandidate.candidate_email} · {currentManualCandidate.target_role}</p>
                {currentManualCandidate.resume_url && <a href={currentManualCandidate.resume_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[#3976cb] hover:underline"><FileText size={12}/> Open submitted resume</a>}
                {currentManualCandidate.resume_url && "source" in currentManualCandidate && currentManualCandidate.source === "uploaded" && <iframe title={`Resume preview - ${currentManualCandidate.resume_name}`} src={currentManualCandidate.resume_url} className="mt-3 h-[420px] w-full rounded-md border border-[#e3eaf3] bg-white" />}
                {"source" in currentManualCandidate && currentManualCandidate.source === "uploaded" && <p className="mt-2 text-[9px] text-[#91a0b3]">Review the PDF yourself. Scores and recommendations below are entered by HR only; no AI score is generated.</p>}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([['technical_skills','Technical skills'],['relevant_experience','Relevant experience'],['projects','Projects'],['education','Education'],['communication','Communication'],['overall_suitability','Overall suitability']] as const).map(([key,label]) => (
                  <label key={key} className="rounded-lg border border-[#e3eaf3] bg-white p-3">
                    <span className="mb-2 block text-[10px] font-medium text-[#526782]">{label} <span className="text-[#91a0b3]">(0–10)</span></span>
                    <input type="number" min={0} max={10} step={1} value={manualScores[key]} onChange={(event) => setManualScores((previous) => ({...previous,[key]:Math.min(10,Math.max(0,Number(event.target.value)||0))}))} className="h-9 w-full rounded-md border border-[#e3eaf3] px-3 text-[11px] text-[#284365] outline-none focus:border-[#8aabe0]" />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-[10px] font-medium text-[#526782]">Strengths<textarea value={manualStrengths} onChange={(event)=>setManualStrengths(event.target.value)} rows={3} placeholder="Enter candidate strengths..." className="mt-1.5 w-full rounded-md border border-[#e3eaf3] bg-white p-3 text-[10px] font-normal outline-none focus:border-[#8aabe0]"/></label>
                <label className="text-[10px] font-medium text-[#526782]">Areas for improvement<textarea value={manualWeaknesses} onChange={(event)=>setManualWeaknesses(event.target.value)} rows={3} placeholder="Enter gaps or concerns..." className="mt-1.5 w-full rounded-md border border-[#e3eaf3] bg-white p-3 text-[10px] font-normal outline-none focus:border-[#8aabe0]"/></label>
              </div>
              <label className="block text-[10px] font-medium text-[#526782]">HR observations<textarea value={manualNotes} onChange={(event)=>setManualNotes(event.target.value)} rows={3} placeholder="Add your evaluation notes..." className="mt-1.5 w-full rounded-md border border-[#e3eaf3] bg-white p-3 text-[10px] font-normal outline-none focus:border-[#8aabe0]"/></label>
              <label className="block text-[10px] font-medium text-[#526782]">Recommendation<select value={manualRecommendation} onChange={(event)=>setManualRecommendation(event.target.value as typeof manualRecommendation)} className="mt-1.5 h-9 w-full rounded-md border border-[#e3eaf3] bg-white px-3 text-[10px] outline-none focus:border-[#8aabe0]"><option value="under_review">Keep under review</option><option value="shortlisted">Shortlist</option><option value="rejected">Reject</option></select></label>
              {manualError && <p className="rounded-md border border-[#f2dada] bg-[#fff7f7] p-3 text-[10px] text-[#bd5555]">{manualError}</p>}
              {manualSavedIds.length > 0 && <p className="text-[10px] text-[#328b67]">Saved {manualSavedIds.length} of {manualCandidates.length} evaluations.</p>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8edf4] bg-white px-5 py-3">
              <button type="button" disabled={manualIndex===0 || manualSaving} onClick={()=>setManualIndex((previous)=>previous-1)} className="inline-flex h-8 items-center gap-1 rounded-md border border-[#e3eaf3] px-3 text-[10px] text-[#60728d] disabled:opacity-40"><ChevronLeft size={13}/> Previous</button>
              <button type="button" disabled={manualSaving} onClick={saveManualEvaluation} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#3976cb] px-4 text-[10px] font-medium text-white hover:bg-[#2f67b4] disabled:opacity-50">{manualSaving ? <RefreshCw size={12} className="animate-spin"/> : <PenLine size={12}/>} {manualSaving ? 'Saving...' : manualIndex === manualCandidates.length-1 ? 'Save & Finish' : 'Save & Next'} <ChevronRight size={13}/></button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
