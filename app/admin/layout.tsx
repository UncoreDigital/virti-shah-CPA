import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Admin | Virti Shah CPA",
    template: "%s | Admin | Virti Shah CPA",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-muted text-foreground font-inter">
      {children}
    </div>
  );
}
