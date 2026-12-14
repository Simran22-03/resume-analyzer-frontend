
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  BriefcaseBusiness,
  FileSearch,
  Clock3,
  CircleUserRound,
  ArrowRight,
  Upload,
  MapPin,
  RefreshCw,
  Building2,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

import api from "@/lib/api";
import EmployeeSidebar from "@/components/EmployeeSidebar";

type DashboardData = {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    company_name?: string | null;
  };

  statistics: {
    resumes_analyzed: number;
    comparisons: number;
    interviews: number;
  };

  recent_activity: {
    title?: string;
    description?: string;
    date?: string;
  }[];

  resume: {
    uploaded: boolean;
    status: string;
  };
};

type Job = {
  id: number;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  description: string;
  requirements: string;
  responsibilities: string;
  experience: string;
  salary_min: string | number | null;
  salary_max: string | number | null;
  application_deadline: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

type JobApplication = {
  id: number;
  job: number;
  employee: number;
  status: string;
  applied_at: string;
  updated_at: string;
};

function getListData<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function formatJobType(value: string) {
  return (value || "Not specified")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatStatus(value: string) {
  return (value || "Applied")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
  if (!value) return "Recently posted";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently posted";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatSalary(
  minimum: string | number | null,
  maximum: string | number | null
) {
  const formatAmount = (value: string | number) =>
    new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(Number(value));

  if (minimum != null && maximum != null) {
    return `₹${formatAmount(minimum)} - ₹${formatAmount(maximum)}`;
  }

  if (minimum != null) {
    return `From ₹${formatAmount(minimum)}`;
  }

  if (maximum != null) {
    return `Up to ₹${formatAmount(maximum)}`;
  }

  return "Salary not specified";
}

function getApplicationStatusStyle(status: string) {
  switch (status) {
    case "selected":
      return "bg-green-50 text-green-700";

    case "rejected":
      return "bg-red-50 text-red-700";

    case "shortlisted":
    case "interview":
      return "bg-blue-50 text-blue-700";

    case "under_review":
      return "bg-amber-50 text-amber-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

export default function EmployeePage() {
  const router = useRouter();

  const [dashboardData, setDashboardData] =
    useState<DashboardData | null>(null);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] =
    useState<JobApplication[]>([]);

  const [jobsLoading, setJobsLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] =
    useState(true);

  const [jobsError, setJobsError] = useState("");
  const [applicationsError, setApplicationsError] =
    useState("");

  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    try {
      const response =
        await api.get<DashboardData>("/dashboard/");

      setDashboardData(response.data);
    } catch (error: any) {
      console.error(
        "Error fetching dashboard:",
        error?.response?.data ||
          error?.message ||
          error
      );
    }
  };

  const fetchJobs = async () => {
    try {
      setJobsLoading(true);
      setJobsError("");

      const response = await api.get(
        "/recruitment/employee/jobs/"
      );

      setJobs(getListData<Job>(response.data));
    } catch (error: any) {
      console.error("Error fetching jobs:", error);

      setJobsError(
        error?.response?.data?.detail ||
          "Unable to load job opportunities."
      );
    } finally {
      setJobsLoading(false);
    }
  };

  const fetchApplications = async () => {
    try {
      setApplicationsLoading(true);
      setApplicationsError("");

      const response = await api.get(
        "/recruitment/employee/my-applications/"
      );

      setApplications(
        getListData<JobApplication>(response.data)
      );
    } catch (error: any) {
      console.error(
        "Error fetching applications:",
        error
      );

      setApplicationsError(
        error?.response?.data?.detail ||
          "Unable to load your applications."
      );
    } finally {
      setApplicationsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchJobs();
    fetchApplications();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);

    await Promise.all([
      fetchDashboard(),
      fetchJobs(),
      fetchApplications(),
    ]);

    setRefreshing(false);
  };

  const resumeUploaded =
    dashboardData?.resume?.uploaded ?? false;

  const resumeStatus =
    dashboardData?.resume?.status || "Loading...";

  const analysisStatus =
    dashboardData?.statistics?.resumes_analyzed &&
    dashboardData.statistics.resumes_analyzed > 0
      ? `${dashboardData.statistics.resumes_analyzed} analysis completed`
      : "No analysis yet";

  const interviewStatus =
    dashboardData?.statistics?.interviews &&
    dashboardData.statistics.interviews > 0
      ? `${dashboardData.statistics.interviews} session completed`
      : "Not started";

  const profileStatus =
    dashboardData?.user?.name
      ? "Profile available"
      : "Loading...";

  const overviewCards = [
    {
      title: "Resume",
      status: resumeStatus,
      description: resumeUploaded
        ? "Resume uploaded"
        : "Upload your resume",
      icon: FileText,
      path: "/employee/resume-analyzer",
    },
    {
      title: "Analysis",
      status: analysisStatus,
      description: "Analyze your resume",
      icon: FileSearch,
      path: "/employee/resume-analyzer",
    },
    {
      title: "Interview",
      status: interviewStatus,
      description: "Prepare for interviews",
      icon: BriefcaseBusiness,
      path: "/employee/interview-prep",
    },
    {
      title: "Profile",
      status: profileStatus,
      description: "Manage your profile",
      icon: CircleUserRound,
      path: "/employee/settings",
    },
  ];

  return (
    <div className="h-screen overflow-hidden bg-[#f7f9fc] text-[#102a56]">
      <div className="flex h-screen">

        <EmployeeSidebar />

        <main className="ml-[236px] flex-1 min-w-0 h-screen">

          {/* HEADER */}

          <header className="flex h-[70px] items-center justify-between border-b border-[#e3eaf3] bg-white px-6">

            <div>
              <h2 className="text-[19px] font-bold">
                Welcome Back!
              </h2>

              <p className="mt-0.5 text-[10px] text-[#71829c]">
                Let's analyze your resume and build your career profile.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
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

          {/* SCROLLABLE DASHBOARD CONTENT */}

          <div className="h-[calc(100vh-70px)] overflow-y-auto px-6 py-5">

            <div className="mb-4">
              <h1 className="text-[20px] font-bold">
                Employee Dashboard
              </h1>

              <p className="mt-1 text-[10px] text-[#71829c]">
                Overview of your resume and career profile.
              </p>
            </div>

            {/* OVERVIEW CARDS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {overviewCards.map((card) => {
                const Icon = card.icon;

                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => router.push(card.path)}
                    className="flex h-[86px] items-center justify-between rounded-xl border border-[#dfe7f1] bg-white px-4 text-left shadow-[0_1px_3px_rgba(20,40,70,0.04)] transition hover:border-[#cbdaf1] hover:shadow-[0_4px_12px_rgba(36,99,235,0.06)]"
                  >
                    <div>
                      <p className="text-[10px] font-medium text-[#8190a6]">
                        {card.title}
                      </p>

                      <h3 className="mt-1 text-[13px] font-semibold">
                        {card.status}
                      </h3>

                      <p className="mt-1 text-[9px] text-[#8a98ab]">
                        {card.description}
                      </p>
                    </div>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#edf4ff] text-[#2463eb]">
                      <Icon size={17} />
                    </div>
                  </button>
                );
              })}

            </div>

            {/* RESUME STATUS AND RECENT ACTIVITY */}

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">

              {/* RESUME STATUS */}

              <section className="min-h-[285px] rounded-xl border border-[#dfe7f1] bg-white shadow-[0_1px_3px_rgba(20,40,70,0.04)]">

                <div className="border-b border-[#e8edf4] px-5 py-3.5">
                  <div className="flex items-center gap-3">

                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf4ff] text-[#2463eb]">
                      <FileSearch size={16} />
                    </div>

                    <div>
                      <h2 className="text-[13px] font-bold">
                        Resume Status
                      </h2>

                      <p className="text-[9px] text-[#8190a6]">
                        Your current resume overview
                      </p>
                    </div>

                  </div>
                </div>

                <div className="flex min-h-[220px] items-center px-6 py-6">

                  <div className="flex w-full items-center gap-5">

                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#f3f6fa] text-[#91a0b2]">
                      <FileText size={27} strokeWidth={1.5} />
                    </div>

                    <div className="flex-1">

                      <p className="text-[9px] font-semibold uppercase tracking-wide text-[#8a98ab]">
                        Current Status
                      </p>

                      <h3 className="mt-1 text-[16px] font-semibold">
                        {dashboardData
                          ? resumeStatus
                          : "Loading..."}
                      </h3>

                      <p className="mt-1 max-w-[470px] text-[10px] leading-relaxed text-[#8190a6]">
                        {resumeUploaded
                          ? "Your resume is available for analysis and career insights."
                          : "Upload your resume to start analyzing your skills, strengths and improvement areas."}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          router.push("/employee/resume-analyzer")
                        }
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2463eb] px-4 py-2.5 text-[10px] font-semibold text-white hover:bg-[#1f57d0]"
                      >
                        <Upload size={13} />

                        {resumeUploaded
                          ? "Open Resume Analyzer"
                          : "Upload Resume"}

                        <ArrowRight size={13} />
                      </button>

                    </div>

                  </div>

                </div>

              </section>

              {/* RECENT ACTIVITY */}

              <section className="min-h-[285px] rounded-xl border border-[#dfe7f1] bg-white shadow-[0_1px_3px_rgba(20,40,70,0.04)]">

                <div className="border-b border-[#e8edf4] px-5 py-3.5">

                  <div className="flex items-center gap-3">

                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf4ff] text-[#2463eb]">
                      <Clock3 size={16} />
                    </div>

                    <div>
                      <h2 className="text-[13px] font-bold">
                        Recent Activity
                      </h2>

                      <p className="text-[9px] text-[#8190a6]">
                        Your latest activity
                      </p>
                    </div>

                  </div>

                </div>

                {dashboardData?.recent_activity &&
                dashboardData.recent_activity.length > 0 ? (

                  <div className="max-h-[220px] overflow-y-auto px-5 py-4">
                    <div className="space-y-3">

                      {dashboardData.recent_activity.map(
                        (activity, index) => (
                          <div
                            key={index}
                            className="rounded-lg bg-[#f7f9fc] px-3 py-3"
                          >
                            <p className="text-[11px] font-semibold">
                              {activity.title || "Activity"}
                            </p>

                            <p className="mt-1 text-[9px] text-[#8190a6]">
                              {activity.description || "Recent activity"}
                            </p>

                            {activity.date && (
                              <p className="mt-1 text-[8px] text-[#9aa8ba]">
                                {activity.date}
                              </p>
                            )}
                          </div>
                        )
                      )}

                    </div>
                  </div>

                ) : (

                  <div className="flex min-h-[220px] flex-col items-center justify-center px-4 text-center">

                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f3f6fa] text-[#9aa8ba]">
                      <Clock3 size={19} />
                    </div>

                    <h3 className="mt-3 text-[12px] font-semibold">
                      No recent activity
                    </h3>

                    <p className="mt-1 max-w-[190px] text-[9px] leading-relaxed text-[#8b98aa]">
                      Your resume analysis and career activities will appear here.
                    </p>

                  </div>

                )}

              </section>

            </div>

            {/* MY APPLICATIONS */}

            <section className="mt-5 rounded-xl border border-[#dfe7f1] bg-white shadow-[0_1px_3px_rgba(20,40,70,0.04)]">

              <div className="flex flex-col gap-2 border-b border-[#e8edf4] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-3">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4ff] text-[#2463eb]">
                    <ClipboardList size={17} />
                  </div>

                  <div>
                    <h2 className="text-[13px] font-bold">
                      My Applications
                    </h2>

                    <p className="text-[9px] text-[#8190a6]">
                      Track the status of your job applications
                    </p>
                  </div>

                </div>

                <span className="rounded-full bg-[#edf4ff] px-3 py-1 text-[10px] font-semibold text-[#2463eb]">
                  {applicationsLoading
                    ? "Loading..."
                    : `${applications.length} Applications`}
                </span>

              </div>

              <div className="p-5">

                {applicationsLoading ? (

                  <p className="py-5 text-center text-[11px] text-[#8190a6]">
                    Loading your applications...
                  </p>

                ) : applicationsError ? (

                  <p className="py-5 text-center text-[11px] text-red-600">
                    {applicationsError}
                  </p>

                ) : applications.length === 0 ? (

                  <div className="py-6 text-center">

                    <BriefcaseBusiness
                      size={25}
                      className="mx-auto text-[#a0adbd]"
                    />

                    <h3 className="mt-3 text-[12px] font-semibold">
                      No applications yet
                    </h3>

                    <p className="mt-1 text-[10px] text-[#8190a6]">
                      Apply for opportunities to track your progress here.
                    </p>

                  </div>

                ) : (

                  <div className="space-y-3">

                    {applications.slice(0, 4).map((application) => (

                      <div
                        key={application.id}
                        className="flex flex-col gap-2 rounded-lg border border-[#edf0f5] bg-[#fbfcfe] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >

                        <div>
                          <p className="text-[11px] font-semibold">
                            Application #{application.id}
                          </p>

                          <p className="mt-1 text-[9px] text-[#8190a6]">
                            Applied on {formatDate(application.applied_at)}
                          </p>
                        </div>

                        <span
                          className={`w-fit rounded-full px-3 py-1 text-[9px] font-semibold ${getApplicationStatusStyle(application.status)}`}
                        >
                          {formatStatus(application.status)}
                        </span>

                      </div>

                    ))}

                  </div>

                )}

              </div>

            </section>

            {/* LATEST JOB OPPORTUNITIES */}

            <section className="mt-5 mb-5 rounded-xl border border-[#dfe7f1] bg-white shadow-[0_1px_3px_rgba(20,40,70,0.04)]">

              <div className="flex flex-col gap-3 border-b border-[#e8edf4] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-3">

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4ff] text-[#2463eb]">
                    <BriefcaseBusiness size={17} />
                  </div>

                  <div>
                    <h2 className="text-[13px] font-bold">
                      Latest Job Opportunities
                    </h2>

                    <p className="text-[9px] text-[#8190a6]">
                      Explore opportunities published by HR
                    </p>
                  </div>

                </div>

                <span className="rounded-full bg-[#edf4ff] px-3 py-1 text-[10px] font-semibold text-[#2463eb]">
                  {jobsLoading
                    ? "Loading jobs..."
                    : `${jobs.length} Available Jobs`}
                </span>

              </div>

              <div className="p-5">

                {jobsLoading ? (

                  <div className="py-8 text-center text-[11px] text-[#8190a6]">
                    Loading latest opportunities...
                  </div>

                ) : jobsError ? (

                  <div className="py-8 text-center">

                    <p className="text-[11px] text-red-600">
                      {jobsError}
                    </p>

                    <button
                      type="button"
                      onClick={fetchJobs}
                      className="mt-3 text-[10px] font-semibold text-[#2463eb] hover:underline"
                    >
                      Try again
                    </button>

                  </div>

                ) : jobs.length === 0 ? (

                  <div className="py-9 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f3f6fa] text-[#9aa8ba]">
                      <BriefcaseBusiness size={22} />
                    </div>

                    <h3 className="mt-3 text-[12px] font-semibold">
                      No job opportunities available
                    </h3>

                    <p className="mt-1 text-[10px] text-[#8190a6]">
                      New opportunities published by HR will appear here.
                    </p>

                  </div>

                ) : (

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                    {jobs.slice(0, 6).map((job) => (

                      <article
                        key={job.id}
                        className="rounded-xl border border-[#e4eaf2] bg-white p-4 transition hover:border-[#cbdaf1] hover:shadow-[0_4px_12px_rgba(36,99,235,0.06)]"
                      >

                        <div className="flex items-start justify-between gap-3">

                          <div className="min-w-0">

                            <h3 className="text-[13px] font-bold text-[#102a56]">
                              {job.title}
                            </h3>

                            <p className="mt-1 text-[10px] text-[#8190a6]">
                              {job.department || "Department not specified"}
                            </p>

                          </div>

                          <span className="shrink-0 rounded-full bg-[#edf4ff] px-2.5 py-1 text-[9px] font-semibold capitalize text-[#2463eb]">
                            {formatJobType(job.employment_type)}
                          </span>

                        </div>

                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-[#8190a6]">

                          <span className="flex items-center gap-1">
                            <MapPin size={12} />
                            {job.location || "Location not specified"}
                          </span>

                          <span className="flex items-center gap-1">
                            <CalendarDays size={12} />
                            {formatDate(job.created_at)}
                          </span>

                        </div>

                        <p className="mt-3 line-clamp-3 text-[10px] leading-relaxed text-[#65758b]">
                          {job.description || "No job description provided."}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0f5] pt-3">

                          <div className="flex items-center gap-1.5 text-[9px] text-[#8190a6]">
                            <Building2 size={12} />
                            {job.experience || "Experience not specified"}
                          </div>

                          <span className="text-[10px] font-semibold text-[#102a56]">
                            {formatSalary(job.salary_min, job.salary_max)}
                          </span>

                        </div>

                      </article>

                    ))}

                  </div>

                )}

              </div>

            </section>

          </div>

        </main>

      </div>
    </div>
  );
}
