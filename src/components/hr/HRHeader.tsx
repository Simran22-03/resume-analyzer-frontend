
"use client";

import Link from "next/link";
import { Bell, Settings, ChevronDown } from "lucide-react";

export default function HRHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-[58px] w-full items-center justify-between border-b border-[#e9edf4] bg-white px-5 sm:px-7">

      {/* Workspace label */}
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-[#64748b]">
          HR Workspace
        </p>
      </div>

      {/* Header Actions */}
      <div className="flex shrink-0 items-center gap-3">

        {/* Notifications */}
        <Link
          href="/hr/notifications"
          aria-label="Notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#718096] transition hover:bg-[#f2f5fb] hover:text-[#2860df]"
        >
          <Bell size={17} strokeWidth={1.8} />
        </Link>

        {/* Settings */}
        <Link
          href="/hr/settings"
          aria-label="Settings"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#718096] transition hover:bg-[#f2f5fb] hover:text-[#2860df]"
        >
          <Settings size={17} strokeWidth={1.8} />
        </Link>

        {/* Profile */}
        <Link
          href="/hr/settings"
          className="flex items-center gap-2 rounded-lg py-1 pl-2 pr-1 transition hover:bg-[#f7f9fc]"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eaf0ff] text-[#3267cc]">
            <span className="text-[11px] font-semibold">HR</span>
          </div>

          <span className="hidden text-[10px] font-medium text-[#53647e] sm:block">
            Account
          </span>

          <ChevronDown
            size={13}
            className="hidden text-[#94a3b8] sm:block"
          />
        </Link>
      </div>
    </header>
  );
}
