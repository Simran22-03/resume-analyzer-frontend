
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import EmployeeSidebar from "@/components/EmployeeSidebar";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  /*
   * These pages already render EmployeeSidebar themselves.
   * Do not render another sidebar or add another margin.
   */

  const pagesWithOwnSidebar = [
    "/employee",
    "/employee/resume-analyzer",
    "/employee/resume-builder",
    "/employee/interview-prep",
    "/employee/settings",
    "/employee/compare",
  ];

  const hasOwnSidebar =
    pagesWithOwnSidebar.includes(pathname) ||
    pathname.startsWith("/employee/resume-builder/") ||
    pathname.startsWith("/employee/interview-prep/interview") ||
    pathname.startsWith("/employee/interview-prep/questions") ||
    pathname.startsWith("/employee/interview-prep/quick-practice/");

  /*
   * Pages with their own sidebar handle their own layout.
   */

  if (hasOwnSidebar) {
    return <>{children}</>;
  }

  /*
   * Jobs uses the shared sidebar and needs layout spacing.
   * Resume Analyzer detail and Interview Practice pages
   * already manage their own content margin.
   */

  const needsLayoutMargin =
    pathname === "/employee/jobs";

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <EmployeeSidebar />

      <main
        className="min-h-screen min-w-0"
        style={{
          marginLeft: needsLayoutMargin
            ? "var(--employee-sidebar-width, 236px)"
            : "0px",
        }}
      >
        {children}
      </main>
    </div>
  );
}
