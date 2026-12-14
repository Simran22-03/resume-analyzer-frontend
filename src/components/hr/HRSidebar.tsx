
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  LayoutDashboard,
  Users,
  FileSearch,
  ClipboardList,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserCircle,
} from "lucide-react";
import { api, clearAuthTokens } from "@/lib/api";

const workspaceLinks = [
  { label: "Overview", href: "/hr", icon: LayoutDashboard },
  { label: "Employees", href: "/hr/candidates", icon: Users },
  { label: "Jobs", href: "/hr/jobs", icon: BriefcaseBusiness },
  { label: "Resume Analyses", href: "/hr/resume-screening", icon: FileSearch },
  { label: "Interview Activity", href: "/hr/interviews", icon: ClipboardList },
  { label: "Reports", href: "/hr/reports", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/hr/settings", icon: Settings },
];

type HRProfile = {
  full_name?: string;
  email?: string;
  company_name?: string;
};

export default function HRSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [profile, setProfile] = useState<HRProfile>({
    full_name: "",
    email: "",
    company_name: "",
  });

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--hr-sidebar-width",
      collapsed ? "76px" : "216px"
    );

    return () => {
      document.documentElement.style.setProperty(
        "--hr-sidebar-width",
        "216px"
      );
    };
  }, [collapsed]);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await api.get("/hr-settings/profile/");
        if (!active) return;

        const nextProfile = response.data;
        setProfile(nextProfile);

        // Keep the locally cached user name synchronized.
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          try {
            const user = JSON.parse(storedUser);
            localStorage.setItem(
              "user",
              JSON.stringify({
                ...user,
                first_name: nextProfile.full_name || user.first_name,
                email: nextProfile.email || user.email,
                phone: nextProfile.phone ?? user.phone,
                location: nextProfile.location ?? user.location,
                company_name:
                  nextProfile.company_name ?? user.company_name,
              })
            );
          } catch {
            // Ignore invalid cached user data.
          }
        }
      } catch (error) {
        console.error("Unable to load HR sidebar profile:", error);

        // Use cached account details if the API is temporarily unavailable.
        try {
          const storedUser = localStorage.getItem("user");
          if (storedUser && active) {
            const user = JSON.parse(storedUser);
            setProfile({
              full_name:
                [user.first_name, user.last_name].filter(Boolean).join(" ") ||
                user.full_name ||
                "",
              email: user.email || "",
              company_name: user.company_name || "",
            });
          }
        } catch {
          // Ignore invalid cached user data.
        }
      }
    };

    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<HRProfile>;
      if (customEvent.detail) {
        setProfile((previous) => ({
          ...previous,
          ...customEvent.detail,
        }));
      } else {
        loadProfile();
      }
    };

    loadProfile();
    window.addEventListener("hr-profile-updated", handleProfileUpdate);

    return () => {
      active = false;
      window.removeEventListener(
        "hr-profile-updated",
        handleProfileUpdate
      );
    };
  }, []);

  const isActive = (href: string) => {
    if (href === "/hr") return pathname === "/hr";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    clearAuthTokens();

    localStorage.removeItem("user");
    localStorage.removeItem("hr-settings-profile");
    localStorage.removeItem("hr-settings-notifications");

    sessionStorage.clear();

    router.replace("/");
    router.refresh();
  };

  const displayName = profile.full_name?.trim() || "HR Administrator";
  const avatarInitial = displayName.charAt(0).toUpperCase();

  return (
    <aside
      className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-[#e8edf4] bg-white transition-all duration-300 ${
        collapsed ? "w-[76px]" : "w-[216px]"
      }`}
    >
      <div
        className={`flex h-[86px] shrink-0 items-center border-b border-[#edf0f5] ${
          collapsed ? "justify-center px-2" : "gap-3 px-5"
        }`}
      >
        <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-xl bg-[#2860df] text-white shadow-sm">
          <Sparkles size={19} strokeWidth={2} />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <h1 className="text-[13px] font-bold leading-tight tracking-[-0.02em] text-[#263b5c]">
              AI Resume
            </h1>
            <p className="text-[10px] font-medium text-[#6282ba]">
              Analyzer
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-[13px] top-[106px] z-50 flex h-[27px] w-[27px] items-center justify-center rounded-full border border-[#e3e8f0] bg-white text-[#8290a5] shadow-sm transition hover:bg-[#f5f8ff] hover:text-[#2860df]"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <div className="flex-1 overflow-y-auto px-3 py-6">
        {!collapsed && (
          <p className="mb-3 px-3 text-[9px] font-semibold uppercase tracking-[0.13em] text-[#a0aaba]">
            Workspace
          </p>
        )}

        <nav className="space-y-1">
          {workspaceLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`group flex h-[35px] items-center rounded-lg transition-all ${
                  collapsed ? "justify-center px-0" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-[#edf3ff] text-[#2860df]"
                    : "text-[#64748b] hover:bg-[#f6f8fc] hover:text-[#315ca5]"
                }`}
              >
                <Icon
                  size={15}
                  strokeWidth={1.8}
                  className={`shrink-0 ${
                    active
                      ? "text-[#2860df]"
                      : "text-[#8291a5] group-hover:text-[#4772bd]"
                  }`}
                />

                {!collapsed && (
                  <span className="truncate text-[11px] font-medium">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-[#edf0f5] p-3">
        <Link
          href="/hr/settings"
          title={collapsed ? displayName : undefined}
          className={`flex items-center rounded-xl bg-[#f7f9fd] transition hover:bg-[#f0f4fc] ${
            collapsed ? "justify-center p-2" : "gap-2.5 px-2.5 py-3"
          }`}
        >
          <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#e7efff] text-sm font-semibold text-[#3970ce]">
            {avatarInitial || <UserCircle size={17} />}
          </div>

          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-[#344762]">
                  {displayName}
                </p>
                <p className="truncate text-[9px] text-[#94a1b3]">
                  {profile.company_name || "Organization account"}
                </p>
              </div>

              <ChevronRight size={13} className="shrink-0 text-[#a0adbd]" />
            </>
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className={`mt-1 flex h-[30px] w-full items-center rounded-lg px-2.5 text-[#8795a8] transition hover:bg-red-50 hover:text-red-600 ${
            collapsed ? "justify-center" : "gap-2"
          }`}
        >
          <LogOut size={13} />
          {!collapsed && (
            <span className="text-[10px] font-medium">Logout</span>
          )}
        </button>
      </div>
    </aside>
  );
}
