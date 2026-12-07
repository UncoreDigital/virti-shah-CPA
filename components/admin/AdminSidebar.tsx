"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Inbox,
  LayoutDashboard,
  Menu,
  PlusCircle,
  X,
} from "lucide-react";
import SignOutButton from "@/components/admin/SignOutButton";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "All Posts", href: "/admin/posts", icon: FileText, exact: false },
  {
    label: "Create New Post",
    href: "/admin/posts/new",
    icon: PlusCircle,
    exact: true,
  },
  {
    label: "Contact Enquiries",
    href: "/admin/enquiries",
    icon: Inbox,
    exact: false,
  },
];

function getMobilePageTitle(pathname: string): string {
  if (pathname === "/admin") {
    return "Dashboard";
  }
  if (pathname.startsWith("/admin/enquiries")) {
    return "Contact Enquiries";
  }
  if (pathname === "/admin/posts") {
    return "All Posts";
  }
  if (pathname === "/admin/posts/new") {
    return "Create New Post";
  }
  if (/^\/admin\/posts\/[^/]+\/edit/.test(pathname)) {
    return "Edit Post";
  }
  if (/^\/admin\/posts\/[^/]+\/preview/.test(pathname)) {
    return "Preview Post";
  }
  return "Blog Management";
}

function SidebarContent({
  pathname,
  userEmail,
  onNavigate,
  closeButton,
}: {
  pathname: string;
  userEmail?: string | null;
  onNavigate?: () => void;
  closeButton?: React.ReactNode;
}) {
  const isItemActive = (href: string, exact: boolean) => {
    if (exact) {
      return pathname === href;
    }
    if (href === "/admin/posts") {
      return (
        pathname === "/admin/posts" ||
        (pathname.startsWith("/admin/posts/") &&
          pathname !== "/admin/posts/new")
      );
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="flex h-full flex-col bg-card">
      {/* Top brand header */}
      <div className="h-1 w-full bg-gradient-navy shrink-0" />
      <div className="px-5 py-5 border-b border-border flex items-start justify-between gap-3">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="block space-y-2 min-w-0"
        >
          <Image
            src={site.logo}
            alt={site.name}
            width={156}
            height={52}
            priority
            className="h-10 w-auto object-contain"
          />
          <p className="font-inter text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
            Blog Management
          </p>
        </Link>
        {closeButton}
      </div>

      {/* Primary navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3.5 py-2.5 font-inter text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-slate hover:bg-muted hover:text-primary"
              )}
            >
              <item.icon
                className={cn(
                  "w-4 h-4 shrink-0",
                  active ? "text-gold-light" : "text-muted-foreground"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer utility section */}
      <div className="border-t border-border p-4 space-y-3 bg-muted/30">
        {userEmail && (
          <div
            title={userEmail}
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 font-inter text-xs text-slate"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">{userEmail}</span>
          </div>
        )}

        <Link
          href="/"
          onClick={onNavigate}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 font-inter text-sm font-medium text-slate hover:text-primary hover:bg-muted transition-colors"
        >
          <span>View Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <SignOutButton />
      </div>
    </div>
  );
}

export default function AdminSidebar({
  userEmail,
}: {
  userEmail?: string | null;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Close mobile drawer automatically on route change.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll and manage focus / Escape key while mobile drawer is open.
  useEffect(() => {
    if (mobileOpen) {
      wasOpenRef.current = true;
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setMobileOpen(false);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }

    document.body.style.overflow = "";
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [mobileOpen]);

  const pageTitle = getMobilePageTitle(pathname);

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside
        aria-label="Admin sidebar"
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:w-64 lg:border-r lg:border-border lg:bg-card"
      >
        <SidebarContent pathname={pathname} userEmail={userEmail} />
      </aside>

      {/* Mobile compact top bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-card border-b border-border">
        <div className="h-1 w-full bg-gradient-navy" />
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="admin-mobile-drawer"
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-background text-primary hover:bg-muted transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="font-inter text-[10px] font-semibold uppercase tracking-widest text-gold leading-none">
                Blog Management
              </p>
              <p className="font-playfair text-base font-bold text-primary truncate mt-0.5">
                {pageTitle}
              </p>
            </div>
          </div>

          <Link href="/admin" className="shrink-0">
            <Image
              src={site.logo}
              alt={site.name}
              width={110}
              height={36}
              className="h-7 w-auto object-contain"
            />
          </Link>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      <div
        id="admin-mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation menu"
        aria-hidden={!mobileOpen}
        className={cn(
          "lg:hidden fixed inset-0 z-50 transition-opacity duration-200",
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-primary/40"
          onClick={() => setMobileOpen(false)}
        />

        {/* Drawer panel */}
        <div
          className={cn(
            "relative h-full w-72 max-w-[85vw] border-r border-border bg-card shadow-elegant-lg transition-transform duration-200 ease-out",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <SidebarContent
            pathname={pathname}
            userEmail={userEmail}
            onNavigate={() => setMobileOpen(false)}
            closeButton={
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border text-slate hover:text-primary hover:bg-muted transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            }
          />
        </div>
      </div>
    </>
  );
}
