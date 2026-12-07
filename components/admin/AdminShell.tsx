import AdminSidebar from "@/components/admin/AdminSidebar";

export default function AdminShell({
  userEmail,
  children,
}: {
  userEmail?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-muted text-foreground font-inter">
      <AdminSidebar userEmail={userEmail} />
      <div className="lg:pl-64 min-h-dvh flex flex-col min-w-0">
        <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
