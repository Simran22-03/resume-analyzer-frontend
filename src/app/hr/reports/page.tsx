"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Users,
  FileSearch,
  UserCheck,
  BriefcaseBusiness,
  BarChart3,
  Download,
  CalendarDays,
  Sparkles,
  Target,
  RefreshCw,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { api } from "@/lib/api";

type Period = "7 days" | "30 days" | "3 months" | "6 months";

interface KPIData {
  total_applications: number;
  resumes_screened: number;
  shortlisted: number;
  selected_candidates: number;
}

interface TrendItem {
  date: string;
  label: string;
  applications: number;
}

interface ATSItem {
  range: string;
  count: number;
}

interface FunnelItem {
  stage: string;
  label: string;
  count: number;
}

interface JobPerformanceItem {
  job_id: number;
  job_title: string;
  department: string;
  total_applications: number;
  shortlisted: number;
  selected: number;
  rejected: number;
}

interface InterviewStatistics {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  no_show: number;
  average_score: number | null;
}

interface ReportsData {
  period: Period;
  kpis: KPIData;
  application_trends: TrendItem[];
  ats_distribution: ATSItem[];
  recruitment_funnel: FunnelItem[];
  job_performance: JobPerformanceItem[];
  interview_statistics: InterviewStatistics;
}

const EMPTY_KPIS: KPIData = {
  total_applications: 0,
  resumes_screened: 0,
  shortlisted: 0,
  selected_candidates: 0,
};

function getErrorMessage(error: any): string {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function formatNumber(value: number | undefined): string {
  return new Intl.NumberFormat("en-IN").format(value || 0);
}

/* =========================================================
   APPLICATION TREND CHART
========================================================= */

function ApplicationTrendChart({
  data,
}: {
  data: TrendItem[];
}) {
  const values = data.map((item) => item.applications);

  const maxValue = Math.max(...values, 1);

  const width = 650;
  const height = 170;
  const padding = 18;

  const points = data.map((item, index) => {
    const x =
      padding +
      (index / Math.max(data.length - 1, 1)) *
        (width - padding * 2);

    const y =
      height -
      padding -
      (item.applications / maxValue) *
        (height - padding * 2);

    return `${x},${y}`;
  });

  const first = points[0];
  const last = points[points.length - 1];

  const polygonPoints =
    points.length > 0
      ? `${first} ${points.join(" ")} ${last
          ?.split(",")
          .map((value, index) =>
            index === 0 ? value : height - padding
          )
          .join(",")} ${first
          .split(",")
          .map((value, index) =>
            index === 0 ? value : height - padding
          )
          .join(",")}`
      : "";

  if (!data.length) {
    return (
      <div className="flex h-[190px] items-center justify-center text-xs text-[#91a0b3]">
        No application data available.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xl font-semibold text-[#284365]">
            {formatNumber(
              values.reduce((sum, value) => sum + value, 0)
            )}
          </p>
          <p className="text-[10px] text-[#91a0b3]">
            Applications received
          </p>
        </div>

        <div className="flex items-center gap-1 text-[10px] text-[#6684ad]">
          <TrendingUp size={13} />
          Application activity
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-3 h-[170px] w-full overflow-visible"
        preserveAspectRatio="none"
      >
        {[0, 1, 2, 3].map((line) => {
          const y =
            padding +
            (line / 3) * (height - padding * 2);

          return (
            <line
              key={line}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              stroke="#e8eef6"
              strokeDasharray="4 4"
            />
          );
        })}

        {points.length > 1 && (
          <polygon
            points={polygonPoints}
            fill="#eaf1fb"
            opacity="0.9"
          />
        )}

        {points.length > 1 && (
          <polyline
            points={points.join(" ")}
            fill="none"
            stroke="#6684ad"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((item, index) => {
          const [x, y] = points[index]
            .split(",")
            .map(Number);

          return (
            <circle
              key={item.date}
              cx={x}
              cy={y}
              r="3.5"
              fill="#6684ad"
              stroke="white"
              strokeWidth="2"
            />
          );
        })}
      </svg>

      <div className="mt-1 flex justify-between text-[9px] text-[#91a0b3]">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/* =========================================================
   ATS DISTRIBUTION
========================================================= */

function ATSDistributionChart({
  data,
}: {
  data: ATSItem[];
}) {
  const maximum = Math.max(
    ...data.map((item) => item.count),
    1
  );

  return (
    <div className="space-y-4 pt-3">
      {data.map((item) => (
        <div key={item.range}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#60728d]">
              {item.range}
            </span>

            <span className="text-[10px] font-semibold text-[#284365]">
              {formatNumber(item.count)}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-[#edf2f8]">
            <div
              className="h-full rounded-full bg-[#7896c1] transition-all"
              style={{
                width: `${(item.count / maximum) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}

      {!data.some((item) => item.count > 0) && (
        <p className="py-8 text-center text-[10px] text-[#91a0b3]">
          No ATS screening data available.
        </p>
      )}
    </div>
  );
}

/* =========================================================
   RECRUITMENT FUNNEL
========================================================= */

function RecruitmentFunnelChart({
  data,
}: {
  data: FunnelItem[];
}) {
  const maximum = Math.max(
    ...data.map((item) => item.count),
    1
  );

  return (
    <div className="space-y-4 pt-3">
      {data.map((item) => (
        <div key={item.stage}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#60728d]">
              {item.label}
            </span>

            <span className="text-[10px] font-semibold text-[#284365]">
              {formatNumber(item.count)}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-[#edf2f8]">
            <div
              className="h-full rounded-full bg-[#7896c1] transition-all"
              style={{
                width: `${(item.count / maximum) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   JOB PERFORMANCE
========================================================= */

function JobPerformance({
  data,
}: {
  data: JobPerformanceItem[];
}) {
  const maximum = Math.max(
    ...data.map((item) => item.total_applications),
    1
  );

  if (!data.length) {
    return (
      <div className="flex flex-1 items-center justify-center py-8 text-[10px] text-[#91a0b3]">
        No job performance data available.
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-3">
      {data.map((job) => (
        <div
          key={job.job_id}
          className="rounded-md border border-[#edf1f6] p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-[#284365]">
                {job.job_title}
              </p>

              <p className="mt-0.5 text-[9px] text-[#91a0b3]">
                {job.department}
              </p>
            </div>

            <span className="rounded-md bg-[#f0f5fc] px-2 py-1 text-[9px] font-semibold text-[#6684ad]">
              {job.total_applications} applications
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf2f8]">
            <div
              className="h-full rounded-full bg-[#7896c1]"
              style={{
                width: `${
                  (job.total_applications / maximum) * 100
                }%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-[9px]">
            <span className="text-[#6684ad]">
              Shortlisted: {job.shortlisted}
            </span>

            <span className="text-green-600">
              Selected: {job.selected}
            </span>

            <span className="text-red-500">
              Rejected: {job.rejected}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   MAIN REPORTS PAGE
========================================================= */

export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>("30 days");

  const [data, setData] = useState<ReportsData | null>(
    null
  );

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [exporting, setExporting] = useState<
    "pdf" | "excel" | null
  >(null);

  const [insights, setInsights] = useState("");

  const [insightsLoading, setInsightsLoading] =
    useState(false);

  const [insightsError, setInsightsError] = useState("");

  /* -------------------------------------------------------
     LOAD REPORT DATA
  ------------------------------------------------------- */

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get<ReportsData>(
        "/reports/analytics/",
        {
          params: {
            period,
          },
        }
      );

      setData(response.data);
    } catch (err: any) {
      setError(getErrorMessage(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  /* -------------------------------------------------------
     EXPORT PDF / EXCEL
  ------------------------------------------------------- */

  const exportReport = async (
    format: "pdf" | "excel"
  ) => {
    setExporting(format);

    try {
      const response = await api.get(
        `/reports/export/${format}/`,
        {
          params: {
            period,
          },
          responseType: "blob",
        }
      );

      const blob = new Blob(
        [response.data],
        {
          type:
            format === "pdf"
              ? "application/pdf"
              : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }
      );

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download =
        format === "pdf"
          ? "recruitment_report.pdf"
          : "recruitment_report.xlsx";

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(getErrorMessage(err));
    } finally {
      setExporting(null);
    }
  };

  /* -------------------------------------------------------
     GENERATE AI INSIGHTS
  ------------------------------------------------------- */

  const generateInsights = async () => {
    setInsightsLoading(true);
    setInsightsError("");
    setInsights("");

    try {
      const response = await api.get(
        "/reports/insights/",
        {
          params: {
            period,
          },
        }
      );

      setInsights(
        response.data?.insights ||
          "No insights were returned."
      );
    } catch (err: any) {
      setInsightsError(getErrorMessage(err));
    } finally {
      setInsightsLoading(false);
    }
  };

  /* -------------------------------------------------------
     KPI CARDS
  ------------------------------------------------------- */

  const metrics = [
    {
      label: "Total Applications",
      value: data?.kpis?.total_applications ?? 0,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Resumes Screened",
      value: data?.kpis?.resumes_screened ?? 0,
      icon: FileSearch,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Shortlisted",
      value: data?.kpis?.shortlisted ?? 0,
      icon: UserCheck,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Selected Candidates",
      value: data?.kpis?.selected_candidates ?? 0,
      icon: BriefcaseBusiness,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
  ];

  const interviewStats = data?.interview_statistics;

  /* -------------------------------------------------------
     RENDER
  ------------------------------------------------------- */

  return (
    <main className="w-full min-w-0 space-y-5 px-5 py-5 sm:px-6">
      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[17px] font-semibold text-[#284365]">
            Reports & Analytics
          </h1>

          <p className="mt-1 text-[10px] text-[#91a0b3]">
            Analyze recruitment activity and monitor hiring
            performance.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#e3eaf3] bg-white px-3 py-2 text-[10px] text-[#71839b]">
          <BarChart3 size={14} />
          Recruitment Insights
        </div>
      </div>

      {/* Filters and export */}

      <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-[#e3eaf3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#284365]">
            Report Period
          </p>

          <p className="mt-1 text-[10px] text-[#91a0b3]">
            Select a period for your recruitment reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <CalendarDays
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8192a9]"
            />

            <select
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as Period)
              }
              className="h-9 rounded-md border border-[#e3eaf3] bg-white pl-9 pr-3 text-[10px] text-[#60728d] outline-none focus:border-[#8aabe0]"
            >
              <option value="7 days">Last 7 days</option>
              <option value="30 days">Last 30 days</option>
              <option value="3 months">Last 3 months</option>
              <option value="6 months">Last 6 months</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => exportReport("pdf")}
            disabled={!!exporting || loading || !data}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#e3eaf3] bg-white px-3 text-[10px] font-medium text-[#60728d] transition hover:bg-[#f8faff] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "pdf" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FileText size={14} />
            )}

            Export PDF
          </button>

          <button
            type="button"
            onClick={() => exportReport("excel")}
            disabled={!!exporting || loading || !data}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#e3eaf3] bg-white px-3 text-[10px] font-medium text-[#60728d] transition hover:bg-[#f8faff] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "excel" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FileSpreadsheet size={14} />
            )}

            Export Excel
          </button>

          <button
            type="button"
            onClick={loadReports}
            disabled={loading}
            title="Refresh reports"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e3eaf3] bg-white text-[#6684ad] transition hover:bg-[#f8faff] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </section>

      {/* Error */}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-[11px] text-red-600">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">
              Unable to load reports
            </p>

            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Loading */}

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-[#e3eaf3] bg-white py-12 text-xs text-[#8192a9]">
          <Loader2 size={17} className="animate-spin" />
          Loading recruitment analytics...
        </div>
      )}

      {!loading && data && (
        <>
          {/* KPI cards */}

          <section>
            <div className="mb-3">
              <h2 className="text-xs font-semibold text-[#284365]">
                Recruitment Overview
              </h2>

              <p className="mt-1 text-[10px] text-[#91a0b3]">
                Key hiring metrics for the selected period.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {metrics.map((metric) => {
                const Icon = metric.icon;

                return (
                  <div
                    key={metric.label}
                    className="flex min-w-0 items-center gap-3 rounded-lg border border-[#e3eaf3] bg-white p-4"
                  >
                    <div
                      className={`shrink-0 rounded-lg p-2.5 ${metric.bg}`}
                    >
                      <Icon
                        size={19}
                        className={metric.color}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-[10px] text-[#8192a9]">
                        {metric.label}
                      </p>

                      <p className="mt-1 text-xl font-semibold text-[#284365]">
                        {formatNumber(metric.value)}
                      </p>

                      <p className="mt-0.5 text-[9px] text-[#a0adbd]">
                        Selected period
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Analytics */}

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-[#284365]">
                  Recruitment Analytics
                </h2>

                <p className="mt-1 text-[10px] text-[#91a0b3]">
                  Insights into candidate activity and hiring
                  performance.
                </p>
              </div>

              <span className="rounded-md bg-[#f0f5fc] px-2.5 py-1.5 text-[9px] font-medium text-[#6684ad]">
                {period}
              </span>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
              {/* Application trends */}

              <div className="flex min-h-[270px] min-w-0 flex-col rounded-lg border border-[#e3eaf3] bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#f0f5fc] p-2.5">
                    <TrendingUp
                      size={18}
                      className="text-[#6684ad]"
                    />
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#284365]">
                      Candidate Application Trends
                    </h3>

                    <p className="mt-1 text-[10px] leading-4 text-[#91a0b3]">
                      Track applications received over time.
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex-1">
                  <ApplicationTrendChart
                    data={data.application_trends}
                  />
                </div>
              </div>

              {/* ATS distribution */}

              <div className="flex min-h-[270px] min-w-0 flex-col rounded-lg border border-[#e3eaf3] bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#f0f5fc] p-2.5">
                    <Target
                      size={18}
                      className="text-[#6684ad]"
                    />
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#284365]">
                      ATS Score Distribution
                    </h3>

                    <p className="mt-1 text-[10px] leading-4 text-[#91a0b3]">
                      Understand candidate performance in resume
                      screening.
                    </p>
                  </div>
                </div>

                <div className="flex-1">
                  <ATSDistributionChart
                    data={data.ats_distribution}
                  />
                </div>
              </div>

              {/* Recruitment funnel */}

              <div className="flex min-h-[270px] min-w-0 flex-col rounded-lg border border-[#e3eaf3] bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#f0f5fc] p-2.5">
                    <Users
                      size={18}
                      className="text-[#6684ad]"
                    />
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#284365]">
                      Recruitment Funnel
                    </h3>

                    <p className="mt-1 text-[10px] leading-4 text-[#91a0b3]">
                      Monitor candidates across each hiring stage.
                    </p>
                  </div>
                </div>

                <div className="flex-1">
                  <RecruitmentFunnelChart
                    data={data.recruitment_funnel}
                  />
                </div>
              </div>

              {/* Job performance */}

              <div className="flex min-h-[270px] min-w-0 flex-col rounded-lg border border-[#e3eaf3] bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#f0f5fc] p-2.5">
                    <BriefcaseBusiness
                      size={18}
                      className="text-[#6684ad]"
                    />
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#284365]">
                      Job-wise Recruitment Performance
                    </h3>

                    <p className="mt-1 text-[10px] leading-4 text-[#91a0b3]">
                      Compare applications and hiring outcomes
                      across jobs.
                    </p>
                  </div>
                </div>

                <div className="flex-1">
                  <JobPerformance
                    data={data.job_performance}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Interview statistics */}

          <section>
            <div className="mb-3">
              <h2 className="text-xs font-semibold text-[#284365]">
                HR Interview Statistics
              </h2>

              <p className="mt-1 text-[10px] text-[#91a0b3]">
                Interview activity and evaluation performance.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {[
                {
                  label: "Total Interviews",
                  value: interviewStats?.total ?? 0,
                  icon: Users,
                },
                {
                  label: "Scheduled",
                  value: interviewStats?.scheduled ?? 0,
                  icon: Clock,
                },
                {
                  label: "Completed",
                  value: interviewStats?.completed ?? 0,
                  icon: CheckCircle2,
                },
                {
                  label: "Cancelled",
                  value: interviewStats?.cancelled ?? 0,
                  icon: XCircle,
                },
                {
                  label: "No Show",
                  value: interviewStats?.no_show ?? 0,
                  icon: AlertCircle,
                },
                {
                  label: "Average Score",
                  value:
                    interviewStats?.average_score !== null &&
                    interviewStats?.average_score !== undefined
                      ? `${interviewStats.average_score}/10`
                      : "N/A",
                  icon: Target,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-lg border border-[#e3eaf3] bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[9px] text-[#8192a9]">
                        {item.label}
                      </p>

                      <Icon
                        size={14}
                        className="text-[#7896c1]"
                      />
                    </div>

                    <p className="mt-2 text-lg font-semibold text-[#284365]">
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Downloadable Reports */}

      <section className="flex flex-col gap-3 rounded-lg border border-[#e3eaf3] bg-white p-4 sm:flex-row sm:items-start">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f0f5fc] text-[#6684ad]">
          <Download size={17} />
        </div>

        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-[#284365]">
            Downloadable Reports
          </h3>

          <p className="mt-1 text-[10px] leading-5 text-[#91a0b3]">
            Download recruitment reports in PDF and Excel
            formats. Reports include recruitment overview,
            application trends, ATS distribution, recruitment
            funnel, job performance and interview statistics.
          </p>
        </div>
      </section>

      {/* AI Insights */}

      <section className="rounded-lg border border-[#e3eaf3] bg-[#f8faff] p-4">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-md bg-white p-2 text-[#6684ad]">
            <Sparkles size={16} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-[#284365]">
                  AI Recruitment Insights
                </h3>

                <p className="mt-1 text-[10px] leading-5 text-[#8192a9]">
                  Generate AI-powered hiring trends, candidate
                  comparisons and recruitment recommendations
                  using your actual recruitment data.
                </p>
              </div>

              <button
                type="button"
                onClick={generateInsights}
                disabled={insightsLoading || loading || !data}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-[#284365] px-3 text-[10px] font-medium text-white transition hover:bg-[#36577f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {insightsLoading ? (
                  <Loader2
                    size={13}
                    className="animate-spin"
                  />
                ) : (
                  <Sparkles size={13} />
                )}

                Generate Insights
              </button>
            </div>

            {insightsError && (
              <div className="mt-3 rounded-md border border-red-100 bg-red-50 p-3 text-[10px] text-red-600">
                {insightsError}
              </div>
            )}

            {insights && (
              <div className="mt-4 whitespace-pre-wrap rounded-md border border-[#e3eaf3] bg-white p-4 text-[11px] leading-6 text-[#526782]">
                {insights}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}