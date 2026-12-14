
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  ChevronDown,
  Users,
  SlidersHorizontal,
  FileText,
  Eye,
  Download,
  X,
  Loader2,
  RefreshCw,
  Check,
} from "lucide-react";
import api from "@/lib/api";

type ApplicationStatus =
  | "Applied"
  | "Under Review"
  | "Shortlisted"
  | "Interview"
  | "Selected"
  | "Rejected";

type CandidateApplication = {
  id: number;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  resume_name: string;
  ats_score: number | null;
  status: string;
  applied_at: string;
};

type ApiApplication = {
  id: number;
  candidate_name?: string;
  candidate_email?: string;
  job_title?: string;
  department?: string;
  resume_name?: string;
  resume_url?: string | null;
  ats_score?: number | null;
  status?: string;
  applied_at?: string;
};

type CandidateDetails = {
  id: number;
  candidate_name?: string;
  candidate_email?: string;
  job_title?: string;
  department?: string;
  resume_name?: string;
  resume_url?: string | null;
  ats_score?: number | null;
  status?: string;
  applied_at?: string;
  cover_letter?: string;
  screening_feedback?: string;
  ai_feedback?: string;
  matched_skills?: string[];
  missing_skills?: string[];
  strengths?: string[];
  weaknesses?: string[];
  recommendations?: string[];
};

const stageOptions = [
  "All Applications",
  "Applied",
  "Under Review",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

const columns = [
  "Candidate",
  "Applied For",
  "Experience",
  "Resume",
  "ATS Score",
  "Application Date",
  "Status",
  "Actions",
];

const statusLabels: Record<string, ApplicationStatus> = {
  applied: "Applied",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  selected: "Selected",
  rejected: "Rejected",
};

const statusValues: Record<ApplicationStatus, string> = {
  Applied: "applied",
  "Under Review": "under_review",
  Shortlisted: "shortlisted",
  Interview: "interview",
  Selected: "selected",
  Rejected: "rejected",
};

function formatStatus(status?: string): ApplicationStatus {
  return statusLabels[status || "applied"] || "Applied";
}

function formatDate(date?: string): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error: any, fallback: string): string {
  const data = error?.response?.data;

  if (data instanceof Blob) {
    return fallback;
  }

  return (
    data?.message ||
    data?.detail ||
    error?.message ||
    fallback
  );
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    Applied: "bg-blue-50 text-blue-700",
    "Under Review": "bg-amber-50 text-amber-700",
    Shortlisted: "bg-violet-50 text-violet-700",
    Interview: "bg-indigo-50 text-indigo-700",
    Selected: "bg-emerald-50 text-emerald-700",
    Rejected: "bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-[#edf1f6] py-4 last:border-0">
      <h3 className="mb-2 text-[11px] font-semibold text-[#344b6d]">
        {title}
      </h3>
      {children}
    </section>
  );
}

function SkillList({
  items,
  emptyText,
}: {
  items?: string[];
  emptyText: string;
}) {
  if (!items?.length) {
    return (
      <p className="text-[10px] text-[#94a1b3]">{emptyText}</p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <span
          key={`${item}-${index}`}
          className="rounded-md border border-[#e3eaf3] bg-[#f7f9fc] px-2.5 py-1 text-[10px] text-[#536984]"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function CandidateDetailsModal({
  application,
  details,
  loading,
  error,
  resumeLoading,
  screeningLoading,
  onClose,
  onResumeAction,
  onRunScreening,
}: {
  application: CandidateApplication;
  details: CandidateDetails | null;
  loading: boolean;
  error: string;
  resumeLoading: boolean;
  screeningLoading: boolean;
  onClose: () => void;
  onResumeAction: (action: "view" | "download") => void;
  onRunScreening: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102a56]/30 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-[680px] overflow-hidden rounded-xl border border-[#e3eaf3] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e8edf4] px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#284365]">
              Candidate Details
            </h2>
            <p className="mt-1 text-[10px] text-[#91a0b3]">
              Application and screening information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate details"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8190a6] hover:bg-[#f3f6fa]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="max-h-[calc(90vh-75px)] overflow-y-auto px-5 py-3">
          {loading ? (
            <div className="flex min-h-[240px] items-center justify-center gap-2 text-[11px] text-[#91a0b3]">
              <Loader2 size={16} className="animate-spin" />
              Loading candidate details...
            </div>
          ) : error ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
              <p className="text-[11px] font-semibold text-rose-600">
                Unable to load candidate details
              </p>
              <p className="mt-2 text-[10px] text-[#91a0b3]">
                {error}
              </p>
            </div>
          ) : details ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#344b6d]">
                    {details.candidate_name || application.candidate_name}
                  </h3>
                  <p className="mt-1 text-[10px] text-[#91a0b3]">
                    {details.candidate_email || application.candidate_email}
                  </p>
                </div>

                <StatusBadge
                  status={formatStatus(details.status || application.status)}
                />
              </div>

              <DetailSection title="Application Information">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[9px] text-[#91a0b3]">Job Title</p>
                    <p className="mt-1 text-[10px] text-[#536984]">
                      {details.job_title || application.job_title}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] text-[#91a0b3]">Department</p>
                    <p className="mt-1 text-[10px] text-[#536984]">
                      {details.department || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] text-[#91a0b3]">Applied Date</p>
                    <p className="mt-1 text-[10px] text-[#536984]">
                      {formatDate(details.applied_at || application.applied_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] text-[#91a0b3]">ATS Score</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#536984]">
                      {details.ats_score ?? application.ats_score ?? "Not analyzed"}
                      {(details.ats_score ?? application.ats_score) !== null &&
                      (details.ats_score ?? application.ats_score) !== undefined
                        ? "%"
                        : ""}
                    </p>
                  </div>
                </div>
              </DetailSection>

              <DetailSection title="Resume">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2 text-[10px] text-[#536984]">
                    <FileText size={15} className="shrink-0" />
                    <span className="truncate">
                      {details.resume_name || application.resume_name}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={resumeLoading}
                      onClick={() => onResumeAction("view")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce6f2] px-3 py-2 text-[10px] font-semibold text-[#42658e] hover:bg-[#f5f8fc] disabled:opacity-50"
                    >
                      <Eye size={13} />
                      View
                    </button>

                    <button
                      type="button"
                      disabled={resumeLoading}
                      onClick={() => onResumeAction("download")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#284b78] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#203e65] disabled:opacity-50"
                    >
                      <Download size={13} />
                      Download
                    </button>
                  </div>
                </div>
              </DetailSection>

              <DetailSection title="Cover Letter">
                <p className="whitespace-pre-wrap text-[10px] leading-5 text-[#60728d]">
                  {details.cover_letter || "No cover letter submitted."}
                </p>
              </DetailSection>

              <DetailSection title="Screening Feedback">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="min-w-0 flex-1 whitespace-pre-wrap text-[10px] leading-5 text-[#60728d]">
                    {details.screening_feedback ||
                      details.ai_feedback ||
                      "No screening feedback available yet. Run AI screening to generate the report."}
                  </p>
                  <button
                    type="button"
                    onClick={onRunScreening}
                    disabled={screeningLoading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#284b78] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#203e65] disabled:opacity-50"
                  >
                    {screeningLoading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    {screeningLoading ? "Screening..." : "Run AI Screening"}
                  </button>
                </div>
              </DetailSection>

              <DetailSection title="Matched Skills">
                <SkillList
                  items={details.matched_skills}
                  emptyText="No matched skills available."
                />
              </DetailSection>

              <DetailSection title="Missing Skills">
                <SkillList
                  items={details.missing_skills}
                  emptyText="No missing skills information available."
                />
              </DetailSection>

              <DetailSection title="Strengths">
                <SkillList
                  items={details.strengths}
                  emptyText="No strengths recorded."
                />
              </DetailSection>

              <DetailSection title="Areas for Improvement">
                <SkillList
                  items={details.weaknesses}
                  emptyText="No weaknesses recorded."
                />
              </DetailSection>

              <DetailSection title="Recommendations">
                <SkillList
                  items={details.recommendations}
                  emptyText="No recommendations available."
                />
              </DetailSection>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function CandidatesPage() {
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("All Applications");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedApplication, setSelectedApplication] =
    useState<CandidateApplication | null>(null);

  const [candidateDetails, setCandidateDetails] =
    useState<CandidateDetails | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [updatingStatusId, setUpdatingStatusId] =
    useState<number | null>(null);

  const [resumeLoading, setResumeLoading] = useState(false);
  const [screeningLoading, setScreeningLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ApplicationStatus>("Shortlisted");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/recruitment/hr/applications/");

      const responseData = response.data;

      const applicationList: ApiApplication[] = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.results)
          ? responseData.results
          : [];

      const formattedApplications: CandidateApplication[] =
        applicationList.map((application) => ({
          id: application.id,
          candidate_name: application.candidate_name || "Unknown Candidate",
          candidate_email: application.candidate_email || "—",
          job_title: application.job_title || "—",
          resume_name: application.resume_name || "Resume unavailable",
          ats_score: application.ats_score ?? null,
          status: application.status || "applied",
          applied_at: application.applied_at || "",
        }));

      setApplications(formattedApplications);
      const availableIds = new Set(formattedApplications.map((item) => item.id));
      setSelectedIds((previous) => previous.filter((id) => availableIds.has(id)));
    } catch (err: any) {
      console.error("Failed to load HR applications:", err);
      setError(
        getErrorMessage(err, "Unable to load applications. Please try again.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const openCandidateDetails = async (
    application: CandidateApplication
  ) => {
    setSelectedApplication(application);
    setCandidateDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const response = await api.get(
        `/recruitment/hr/applications/${application.id}/`
      );

      setCandidateDetails(response.data);
    } catch (err: any) {
      console.error("Failed to load candidate details:", err);
      setDetailsError(
        getErrorMessage(err, "Unable to load candidate details.")
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeCandidateDetails = () => {
    setSelectedApplication(null);
    setCandidateDetails(null);
    setDetailsError("");
  };

  const updateApplicationStatus = async (
    applicationId: number,
    newStatus: ApplicationStatus
  ) => {
    try {
      setUpdatingStatusId(applicationId);
      setError("");

      await api.patch(
        `/recruitment/hr/applications/${applicationId}/status/`,
        { status: statusValues[newStatus] }
      );

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? { ...application, status: statusValues[newStatus] }
            : application
        )
      );

      setSelectedApplication((previous) =>
        previous?.id === applicationId
          ? { ...previous, status: statusValues[newStatus] }
          : previous
      );

      setCandidateDetails((previous) =>
        previous?.id === applicationId
          ? { ...previous, status: statusValues[newStatus] }
          : previous
      );
    } catch (err: any) {
      console.error("Failed to update application status:", err);
      setError(
        getErrorMessage(err, "Unable to update application status.")
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const runCandidateScreening = async () => {
    if (!selectedApplication) return;

    try {
      setScreeningLoading(true);
      setDetailsError("");

      const response = await api.post(
        `/recruitment/hr/applications/${selectedApplication.id}/screen/`
      );

      setCandidateDetails(response.data);

      setApplications((previous) =>
        previous.map((item) =>
          item.id === selectedApplication.id
            ? { ...item, ats_score: response.data.ats_score ?? null }
            : item
        )
      );
    } catch (err: any) {
      console.error("Candidate screening failed:", err);
      setDetailsError(
        getErrorMessage(
          err,
          "Unable to screen this resume. Check the PDF and Groq configuration."
        )
      );
    } finally {
      setScreeningLoading(false);
    }
  };

  const handleResumeAction = async (
    action: "view" | "download"
  ) => {
    if (!selectedApplication) return;

    let previewWindow: Window | null = null;
    let objectUrl: string | null = null;

    try {
      setResumeLoading(true);

      if (action === "view") {
        previewWindow = window.open("", "_blank");
      }

      const response = await api.get(
        `/recruitment/hr/applications/${selectedApplication.id}/resume/`,
        {
          params: { action },
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      objectUrl = URL.createObjectURL(pdfBlob);

      if (action === "view") {
        if (previewWindow) {
          previewWindow.location.href = objectUrl;
        } else {
          window.open(objectUrl, "_blank");
        }

        window.setTimeout(() => {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        }, 60000);
      } else {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download =
          selectedApplication.resume_name || "resume.pdf";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(objectUrl);
      }
    } catch (err: any) {
      console.error("Resume access failed:", err);

      if (previewWindow && !previewWindow.closed) {
        previewWindow.close();
      }

      let message = "Unable to access this resume. Please try again.";

      if (err?.response?.data instanceof Blob) {
        try {
          const errorData = await err.response.data.text();
          const parsed = JSON.parse(errorData);
          message = parsed.message || parsed.detail || message;
        } catch {
          // Keep fallback message.
        }
      } else {
        message = getErrorMessage(err, message);
      }

      window.alert(message);
    } finally {
      setResumeLoading(false);
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const searchTerm = search.toLowerCase().trim();

      const matchesSearch =
        !searchTerm ||
        application.candidate_name.toLowerCase().includes(searchTerm) ||
        application.candidate_email.toLowerCase().includes(searchTerm) ||
        application.job_title.toLowerCase().includes(searchTerm);

      const matchesStage =
        stage === "All Applications" ||
        formatStatus(application.status) === stage;

      return matchesSearch && matchesStage;
    });
  }, [applications, search, stage]);

  const visibleApplicationIds = useMemo(
    () => filteredApplications.map((application) => application.id),
    [filteredApplications]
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

  const updateBulkApplicationStatus = async () => {
    if (!selectedIds.length) return;

    try {
      setBulkLoading(true);
      setError("");

      await api.patch("/recruitment/hr/applications/bulk-status/", {
        application_ids: selectedIds,
        status: statusValues[bulkStatus],
      });

      setApplications((previous) =>
        previous.map((application) =>
          selectedIds.includes(application.id)
            ? { ...application, status: statusValues[bulkStatus] }
            : application
        )
      );

      setSelectedApplication((previous) =>
        previous && selectedIds.includes(previous.id)
          ? { ...previous, status: statusValues[bulkStatus] }
          : previous
      );

      setCandidateDetails((previous) =>
        previous && selectedIds.includes(previous.id)
          ? { ...previous, status: statusValues[bulkStatus] }
          : previous
      );

      setSelectedIds([]);
    } catch (err: any) {
      console.error("Bulk status update failed:", err);
      setError(
        getErrorMessage(err, "Unable to update selected applications.")
      );
    } finally {
      setBulkLoading(false);
    }
  };

  const exportApplications = async () => {
    try {
      setExportLoading(true);
      setError("");

      const response = await api.get(
        "/recruitment/hr/applications/export/",
        {
          responseType: "blob",
        }
      );

      const blob = new Blob(
        [response.data],
        { type: "text/csv;charset=utf-8;" }
      );

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = "recruitment_applications.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (err: any) {
      console.error("Application export failed:", err);
      setError(
        getErrorMessage(err, "Unable to export applications.")
      );
    } finally {
      setExportLoading(false);
    }
  };

  const summaryCards = useMemo(
    () => [
      {
        label: "Total Applications",
        value: applications.length,
      },
      {
        label: "Under Review",
        value: applications.filter(
          (application) =>
            formatStatus(application.status) === "Under Review"
        ).length,
      },
      {
        label: "Shortlisted",
        value: applications.filter(
          (application) =>
            formatStatus(application.status) === "Shortlisted"
        ).length,
      },
      {
        label: "Selected",
        value: applications.filter(
          (application) =>
            formatStatus(application.status) === "Selected"
        ).length,
      },
    ],
    [applications]
  );

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 px-5 py-4 sm:px-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-semibold text-[#20385f]">
            Candidates
          </h1>
          <p className="mt-1 text-[10px] text-[#91a0b3]">
            Manage and review candidates who have applied for your job openings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setRefreshing(true);
            loadApplications();
          }}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e3eaf3] bg-white px-3 text-[10px] font-medium text-[#60728d] hover:bg-[#f8faff] disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryCards.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#e3eaf3] bg-white px-4 py-3"
          >
            <p className="text-[9px] font-medium text-[#91a0b3]">
              {item.label}
            </p>
            <p className="mt-2 text-[21px] font-semibold text-[#263e61]">
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-[#e3eaf3] bg-white p-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a0b3]"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by candidate name, email or job title"
              aria-label="Search applications"
              className="h-10 w-full rounded-lg border border-[#e3eaf3] bg-white pl-9 pr-3 text-[11px] text-[#284365] outline-none placeholder:text-[#9aa8ba] focus:border-[#8aabe0]"
            />
          </div>

          <div className="relative w-full md:w-[190px]">
            <SlidersHorizontal
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91a0b3]"
            />
            <select
              value={stage}
              onChange={(event) => setStage(event.target.value)}
              aria-label="Filter applications by status"
              className="h-10 w-full appearance-none rounded-lg border border-[#e3eaf3] bg-white pl-9 pr-8 text-[11px] text-[#60728d] outline-none focus:border-[#8aabe0]"
            >
              {stageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#91a0b3]"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-rose-100 bg-rose-50 px-4 py-2.5 text-[10px] text-rose-600">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-[#e3eaf3] bg-white">
        <div className="flex items-center justify-between border-b border-[#e8edf4] px-4 py-3.5">
          <div>
            <h2 className="text-[12px] font-semibold text-[#344b6d]">
              Job Applications
            </h2>
            <p className="mt-1 text-[9px] text-[#94a1b3]">
              Candidates who submitted applications to your jobs.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="rounded-full bg-[#f1f5fc] px-2.5 py-1 text-[9px] font-semibold text-[#617b9f]">
              {loading
                ? "Loading..."
                : `${filteredApplications.length} applications`}
            </span>

            <button
              type="button"
              onClick={exportApplications}
              disabled={
                exportLoading ||
                loading ||
                applications.length === 0
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#dce6f2] bg-white px-2.5 text-[9px] font-medium text-[#526b89] shadow-sm transition-colors hover:border-[#c8d5e5] hover:bg-[#f8faff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exportLoading ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}
              Export CSV
            </button>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8edf4] bg-[#f8faff] px-4 py-3">
            <p className="text-[10px] font-medium text-[#536984]">
              {selectedIds.length} application
              {selectedIds.length === 1 ? "" : "s"} selected
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(event) =>
                  setBulkStatus(event.target.value as ApplicationStatus)
                }
                aria-label="Bulk application status"
                className="h-8 rounded-lg border border-[#dce6f2] bg-white px-2 text-[10px] text-[#536984] outline-none"
              >
                {stageOptions.slice(1).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={updateBulkApplicationStatus}
                disabled={bulkLoading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#284b78] px-3 text-[10px] font-semibold text-white hover:bg-[#203e65] disabled:opacity-50"
              >
                {bulkLoading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Check size={12} />
                )}
                Apply to selected
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                disabled={bulkLoading}
                className="h-8 rounded-lg border border-[#dce6f2] bg-white px-3 text-[10px] text-[#60728d] hover:bg-[#f5f8fc]"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e8edf4] bg-[#fafbfd]">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible applications"
                    checked={allVisibleSelected}
                    onChange={toggleVisibleSelection}
                    disabled={
                      loading ||
                      visibleApplicationIds.length === 0
                    }
                    className="h-3.5 w-3.5 cursor-pointer accent-[#284b78]"
                  />
                </th>

                {columns.map((column) => (
                  <th
                    key={column}
                    className="whitespace-nowrap px-5 py-3.5 text-[9px] font-semibold uppercase tracking-[0.07em] text-[#8192a9]"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9}>
                    <div className="flex min-h-[220px] items-center justify-center text-[11px] text-[#91a0b3]">
                      Loading applications...
                    </div>
                  </td>
                </tr>
              ) : filteredApplications.length > 0 ? (
                filteredApplications.map((application) => (
                  <tr
                    key={application.id}
                    className="border-b border-[#edf1f6] last:border-0 transition hover:bg-[#fafcff]"
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${application.candidate_name}`}
                        checked={selectedIds.includes(application.id)}
                        onChange={() =>
                          toggleApplicationSelection(application.id)
                        }
                        className="h-3.5 w-3.5 cursor-pointer accent-[#284b78]"
                      />
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => openCandidateDetails(application)}
                        className="text-left text-[11px] font-semibold text-[#344b6d] hover:text-[#2463a8] hover:underline"
                      >
                        {application.candidate_name}
                      </button>

                      <p className="mt-1 text-[9px] text-[#94a1b3]">
                        {application.candidate_email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-[10px] font-medium text-[#536984]">
                      {application.job_title}
                    </td>

                    <td className="px-5 py-4 text-[10px] text-[#71819a]">
                      Not available
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-[10px] text-[#5475a5]">
                        <FileText size={14} />
                        <span className="max-w-[150px] truncate">
                          {application.resume_name}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-[10px] font-semibold text-[#536984]">
                      {application.ats_score === null
                        ? "Not analyzed"
                        : `${application.ats_score}%`}
                    </td>

                    <td className="px-5 py-4 text-[10px] text-[#71819a]">
                      {formatDate(application.applied_at)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <select
                          aria-label={`Update status for ${application.candidate_name}`}
                          value={formatStatus(application.status)}
                          disabled={
                            updatingStatusId === application.id
                          }
                          onChange={(event) =>
                            updateApplicationStatus(
                              application.id,
                              event.target.value as ApplicationStatus
                            )
                          }
                          className={`h-7 min-w-[112px] max-w-[132px] cursor-pointer rounded-md border px-2.5 text-[9px] font-semibold outline-none transition-colors focus:ring-2 focus:ring-[#dce8f7] disabled:cursor-wait disabled:opacity-60 ${
                            {
                              Applied:
                                "border-blue-100 bg-blue-50 text-blue-700",
                              "Under Review":
                                "border-amber-100 bg-amber-50 text-amber-700",
                              Shortlisted:
                                "border-violet-100 bg-violet-50 text-violet-700",
                              Interview:
                                "border-indigo-100 bg-indigo-50 text-indigo-700",
                              Selected:
                                "border-emerald-100 bg-emerald-50 text-emerald-700",
                              Rejected:
                                "border-rose-100 bg-rose-50 text-rose-700",
                            }[formatStatus(application.status)]
                          }`}
                        >
                          {stageOptions.slice(1).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>

                        {updatingStatusId === application.id && (
                          <span className="text-[9px] text-[#91a0b3]">
                            Updating...
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => openCandidateDetails(application)}
                        className="inline-flex h-7 items-center whitespace-nowrap rounded-md border border-[#dce6f2] bg-white px-2.5 text-[9px] font-medium text-[#42658e] transition-colors hover:border-[#c8d5e5] hover:bg-[#f7faff]"
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9}>
                    <div className="flex min-h-[220px] flex-col items-center justify-center px-5 py-8 text-center">
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#e7edf5] bg-[#f8faff] text-[#8da0ba]">
                        <Users size={20} strokeWidth={1.7} />
                      </div>

                      <h3 className="text-[11px] font-semibold text-[#526782]">
                        {search || stage !== "All Applications"
                          ? "No matching applications"
                          : "No applications received yet"}
                      </h3>

                      <p className="mt-1 max-w-[330px] text-[10px] leading-5 text-[#91a0b3]">
                        {search || stage !== "All Applications"
                          ? "Try changing your search or application status filter."
                          : "Applications submitted by employees for your published jobs will appear here."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedApplication && (
        <CandidateDetailsModal
          application={selectedApplication}
          details={candidateDetails}
          loading={detailsLoading}
          error={detailsError}
          resumeLoading={resumeLoading}
          screeningLoading={screeningLoading}
          onClose={closeCandidateDetails}
          onResumeAction={handleResumeAction}
          onRunScreening={runCandidateScreening}
        />
      )}
    </div>
  );
}
