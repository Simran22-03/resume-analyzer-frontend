import HRSidebar from "@/components/hr/HRSidebar";
import HRHeader from "@/components/hr/HRHeader";

export default function HRLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <HRSidebar />

      <div
        className="min-h-screen min-w-0 transition-[margin] duration-300"
        style={{ marginLeft: "var(--hr-sidebar-width, 216px)" }}
      >
        <HRHeader />

        <main className="min-w-0 w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
