
"use client";

import { useEffect, useState } from "react";

import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  FileSearch,
  ShieldCheck,
  Users,
  UserRoundPlus,
  ChartNoAxesCombined,
} from "lucide-react";

import { api } from "@/lib/api";

type DashboardData = {
  metrics: {
    total_candidates: number;
    resume_analyses_this_month: number;
    interviews_completed_this_month: number;
  };

  engagement: {
    score: number;
    resume_engagement: number;
    interview_engagement: number;
    active_candidates: number;
    active_candidate_count: number;
  };

  insights: string[];

  recent_activity: {
    type: string;
    title: string;
    description: string;
    timestamp: string;
  }[];

  meta: {
    month: string;
    active_window_days: number;
  };
};

const quickActions = [
  {
    title: "Add employee",
    description: "Create an employee account",
    icon: UserRoundPlus,
    href: "/hr/candidates",
  },
  {
    title: "View employee reports",
    description: "Review organization performance",
    icon: ChartNoAxesCombined,
    href: "/hr/reports",
  },
  {
    title: "Review resume analyses",
    description: "Explore employee resume assessments",
    icon: FileSearch,
    href: "/hr/resume-screening",
  },
];

type MetricCardProps = {
  label: string;
  value: string;
  note: string;
  icon: React.ElementType;
};

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
}: MetricCardProps) {
  return (
    <section className="min-w-0 rounded-xl border border-[#e5eaf2] bg-white p-4 shadow-sm">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0f5ff] text-[#5278bd]">
        <Icon size={16} strokeWidth={1.8} />
      </div>

      <p className="text-[9px] font-semibold tracking-[0.12em] text-[#8b9ab0]">
        {label}
      </p>

      <p className="mt-2 text-[25px] font-semibold leading-none tabular-nums text-[#20385f]">
        {value}
      </p>

      <p className="mt-2 text-[10px] text-[#9aa7b8]">
        {note}
      </p>
    </section>
  );
}

function EngagementRow({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-medium text-[#71819a]">
          {label}
        </span>

        <span className="text-[10px] font-semibold text-[#536984]">
          {safeValue}%
        </span>
      </div>

      <div className="h-[5px] overflow-hidden rounded-full bg-[#edf1f7]">
        <div
          className="h-full rounded-full bg-[#3972df]"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}

function formatActivityDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function HRDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          "/hr-dashboard/overview/"
        );

        if (isMounted) {
          setData(response.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(
            err?.response?.data?.detail ||
              err?.response?.data?.message ||
              "Unable to load HR dashboard data."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const metrics = [
    {
      label: "TOTAL CANDIDATES",
      value: data
        ? String(data.metrics.total_candidates)
        : loading
          ? "..."
          : "—",
      note: "Unique candidates managed by you",
      icon: Users,
    },
    {
      label: "RESUME ANALYSES",
      value: data
        ? String(data.metrics.resume_analyses_this_month)
        : loading
          ? "..."
          : "—",
      note: data?.meta.month
        ? `Completed in ${data.meta.month}`
        : "Completed this month",
      icon: FileSearch,
    },
    {
      label: "INTERVIEWS COMPLETED",
      value: data
        ? String(data.metrics.interviews_completed_this_month)
        : loading
          ? "..."
          : "—",
      note: data?.meta.month
        ? `Completed in ${data.meta.month}`
        : "Completed this month",
      icon: BriefcaseBusiness,
    },
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f6f8fc]">
      <div className="mx-auto w-full max-w-[1500px] space-y-4 px-5 py-4 sm:px-6">

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {metrics.map((metric) => (
            <MetricCard
              key={metric.label}
              {...metric}
            />
          ))}
        </div>

        {/* Main Dashboard Sections */}
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.9fr)]">

          {/* Organization Engagement */}
          <section className="rounded-xl border border-[#e5eaf2] bg-white p-5 shadow-sm">

            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-semibold tracking-[0.12em] text-[#6687bd]">
                  PERFORMANCE
                </p>

                <h2 className="mt-1 text-[13px] font-semibold text-[#20385f]">
                  Organization Engagement &amp; Performance
                </h2>

                <p className="mt-1 text-[10px] text-[#94a1b3]">
                  Candidate participation across your recruitment activity.
                </p>
              </div>

              <a
                href="/hr/reports"
                className="inline-flex shrink-0 items-center gap-1 text-[9px] font-semibold text-[#426fc3] hover:text-[#245bd7]"
              >
                View full report
                <ArrowRight size={11} />
              </a>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[115px_minmax(0,1fr)] sm:items-center">

              <div className="flex min-h-[105px] flex-col items-center justify-center rounded-xl bg-[#f2f6ff] px-3 py-4 text-center">
                <span className="text-[27px] font-semibold leading-none text-[#2d62c8]">
                  {data
                    ? `${data.engagement.score}%`
                    : loading
                      ? "..."
                      : "—"}
                </span>

                <span className="mt-2 text-[8px] font-semibold tracking-[0.1em] text-[#6d83a7]">
                  ENGAGEMENT SCORE
                </span>
              </div>

              <div className="space-y-5">
                <EngagementRow
                  label="Resume engagement"
                  value={data?.engagement.resume_engagement ?? 0}
                />

                <EngagementRow
                  label="Interview engagement"
                  value={data?.engagement.interview_engagement ?? 0}
                />

                <EngagementRow
                  label="Active candidates (last 30 days)"
                  value={data?.engagement.active_candidates ?? 0}
                />
              </div>
            </div>

            {/* HR Insights */}
            <div className="mt-5 rounded-lg border border-[#f0e7bd] bg-[#fffbed] px-4 py-3">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  size={14}
                  className="mt-0.5 shrink-0 text-[#b18b2e]"
                />

                <div>
                  <p className="text-[10px] font-semibold text-[#806b32]">
                    Key HR insights
                  </p>

                  {loading ? (
                    <p className="mt-1 text-[9px] leading-4 text-[#9a895c]">
                      Loading organization insights...
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-1 text-[9px] leading-4 text-[#9a895c]">
                      {(data?.insights || [
                        "No HR insights are available yet.",
                      ]).map((insight, index) => (
                        <li key={index}>
                          • {insight}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="rounded-xl border border-[#e5eaf2] bg-white p-5 shadow-sm">
            <div className="mb-4">
              <p className="text-[9px] font-semibold tracking-[0.12em] text-[#8b9ab0]">
                QUICK ACTIONS
              </p>

              <h2 className="mt-1 text-[13px] font-semibold text-[#20385f]">
                What do you want to do?
              </h2>
            </div>

            <div className="divide-y divide-[#edf1f6]">
              {quickActions.map((action) => {
                const Icon = action.icon;

                return (
                  <a
                    key={action.title}
                    href={action.href}
                    className="group flex items-center gap-3 py-4 first:pt-2"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f1f5fc] text-[#6482b3] transition group-hover:bg-[#e8efff] group-hover:text-[#315fc0]">
                      <Icon size={15} strokeWidth={1.8} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold text-[#344b6d]">
                        {action.title}
                      </span>

                      <span className="mt-1 block text-[9px] text-[#96a3b5]">
                        {action.description}
                      </span>
                    </span>

                    <ArrowRight
                      size={13}
                      className="shrink-0 text-[#a5b1c0] transition group-hover:translate-x-0.5 group-hover:text-[#426fc3]"
                    />
                  </a>
                );
              })}
            </div>
          </section>
        </div>

        {/* Recent Activity */}
        <section className="rounded-xl border border-[#e5eaf2] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[9px] font-semibold tracking-[0.12em] text-[#8b9ab0]">
                ORGANIZATION ACTIVITY
              </p>

              <h2 className="mt-1 text-[12px] font-semibold text-[#20385f]">
                Recent activity
              </h2>

              <p className="mt-1 text-[9px] text-[#9aa7b8]">
                Recent recruitment, resume screening and interview updates.
              </p>
            </div>

            <Activity
              size={17}
              className="shrink-0 text-[#8da2c2]"
            />
          </div>

          {error && (
            <p className="mt-3 text-[10px] text-red-600">
              {error}
            </p>
          )}

          {!error && loading && (
            <p className="mt-3 text-[10px] text-[#96a3b5]">
              Loading recent activity...
            </p>
          )}

          {!loading && !error && (
            <div className="mt-3 divide-y divide-[#edf1f6]">
              {(data?.recent_activity || []).length === 0 ? (
                <p className="py-3 text-[10px] text-[#96a3b5]">
                  No recent HR activity is available yet.
                </p>
              ) : (
                data!.recent_activity.map((item, index) => (
                  <div
                    key={`${item.type}-${item.timestamp}-${index}`}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[10px] font-semibold text-[#344b6d]">
                        {item.title}
                      </p>

                      <p className="mt-1 text-[9px] text-[#96a3b5]">
                        {item.description}
                      </p>
                    </div>

                    <span className="text-[9px] text-[#96a3b5]">
                      {formatActivityDate(item.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
