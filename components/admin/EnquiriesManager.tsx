"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import DeleteEnquiryDialog from "@/components/admin/DeleteEnquiryDialog";
import {
  EnquiryStatusBadge,
  NotificationStatusBadge,
} from "@/components/admin/EnquiryBadges";
import { formatPostDate } from "@/lib/blog/validation";
import type { ContactEnquiry, EnquiryStatus } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | EnquiryStatus;

const PAGE_SIZE = 10;

const STATUS_TABS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "New", value: "new" },
  { label: "Contacted", value: "contacted" },
  { label: "Resolved", value: "resolved" },
];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function EnquiriesManager({
  initialEnquiries,
}: {
  initialEnquiries: ContactEnquiry[];
}) {
  const router = useRouter();
  const [enquiries, setEnquiries] =
    useState<ContactEnquiry[]>(initialEnquiries);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedEnquiry, setSelectedEnquiry] = useState<ContactEnquiry | null>(
    null
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<EnquiryStatus | null>(
    null
  );
  const [isRetryingEmail, setIsRetryingEmail] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailSuccess, setDetailSuccess] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<ContactEnquiry | null>(null);

  const counts = useMemo(() => {
    let newCount = 0;
    let contactedCount = 0;
    let resolvedCount = 0;

    enquiries.forEach((item) => {
      if (item.status === "new") newCount += 1;
      else if (item.status === "contacted") contactedCount += 1;
      else if (item.status === "resolved") resolvedCount += 1;
    });

    return {
      total: enquiries.length,
      new: newCount,
      contacted: contactedCount,
      resolved: resolvedCount,
    };
  }, [enquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }

      if (q) {
        const haystack = [item.name, item.email, item.firm ?? ""]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [enquiries, searchQuery, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEnquiries.length / PAGE_SIZE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedEnquiries = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredEnquiries.slice(start, start + PAGE_SIZE);
  }, [filteredEnquiries, currentPage]);

  useEffect(() => {
    if (!selectedEnquiry) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleteTarget) {
        setSelectedEnquiry(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEnquiry, deleteTarget]);

  const openEnquiryDetails = async (enquiry: ContactEnquiry) => {
    setSelectedEnquiry(enquiry);
    setDetailError("");
    setDetailSuccess("");
    setIsLoadingDetail(true);

    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiry.id)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.enquiry) {
          setSelectedEnquiry(data.enquiry);
          setEnquiries((prev) =>
            prev.map((item) =>
              item.id === data.enquiry.id ? data.enquiry : item
            )
          );
        }
      }
    } catch {
      // Keep the already loaded row data visible if refresh fails.
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleStatusUpdate = async (
    enquiryId: string,
    nextStatus: EnquiryStatus
  ) => {
    if (updatingStatus || isRetryingEmail) {
      return;
    }

    setDetailError("");
    setDetailSuccess("");
    setUpdatingStatus(nextStatus);

    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.enquiry) {
        setDetailError(
          data.error || "Unable to update status. Please try again."
        );
        return;
      }

      const updated = data.enquiry as ContactEnquiry;
      setEnquiries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSelectedEnquiry(updated);
      setDetailSuccess(`Marked as ${updated.status}.`);
      router.refresh();
    } catch {
      setDetailError("Network error while updating enquiry status.");
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleRetryNotification = async (enquiryId: string) => {
    if (isRetryingEmail || updatingStatus) {
      return;
    }

    setDetailError("");
    setDetailSuccess("");
    setIsRetryingEmail(true);

    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}/retry`,
        {
          method: "POST",
        }
      );

      const data = await res.json().catch(() => ({}));
      if (data.enquiry) {
        const updated = data.enquiry as ContactEnquiry;
        setEnquiries((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setSelectedEnquiry(updated);
      }

      if (!res.ok) {
        setDetailError(
          data.error ||
            "Email delivery failed. Please verify SMTP settings and try again."
        );
        return;
      }

      setDetailSuccess(
        "Owner notification and visitor acknowledgement emails sent."
      );
      router.refresh();
    } catch {
      setDetailError("Network error while retrying email notification.");
    } finally {
      setIsRetryingEmail(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (value: StatusFilter) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const statCards = [
    {
      label: "Total Enquiries",
      value: counts.total,
      icon: Inbox,
      iconBg: "bg-primary/10 text-primary",
    },
    {
      label: "New",
      value: counts.new,
      icon: Clock,
      iconBg: "bg-amber-100 text-amber-700",
    },
    {
      label: "Contacted",
      value: counts.contacted,
      icon: MessageSquare,
      iconBg: "bg-sky-100 text-sky-700",
    },
    {
      label: "Resolved",
      value: counts.resolved,
      icon: CheckCircle2,
      iconBg: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-card rounded-2xl border border-border shadow-sm p-5 flex items-center justify-between gap-3"
          >
            <div>
              <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </p>
              <p className="font-playfair text-2xl sm:text-3xl font-bold text-primary mt-1">
                {stat.value}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.iconBg}`}
            >
              <stat.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Search & Status Filter Bar */}
      <div className="bg-card rounded-2xl border border-border shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search enquiries by name, email, or firm"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search by name, email, or firm..."
              className="w-full rounded-lg border border-input bg-background pl-10 pr-8 py-2 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter enquiries by status"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleStatusFilterChange(tab.value)}
                aria-pressed={statusFilter === tab.value}
                className={cn(
                  "rounded-full px-3.5 py-1.5 font-inter text-xs sm:text-sm font-medium transition-colors",
                  statusFilter === tab.value
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-slate hover:text-primary"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Enquiries Table / Cards */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        {enquiries.length === 0 ? (
          <div className="p-10 sm:p-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <Inbox className="w-6 h-6 text-primary" />
            </div>
            <h2 className="font-playfair text-xl font-semibold text-primary">
              No contact enquiries yet
            </h2>
            <p className="font-inter text-sm text-slate mt-2 max-w-md mx-auto">
              Submissions from the website contact form will appear here
              automatically so your team can track and respond to leads.
            </p>
          </div>
        ) : filteredEnquiries.length === 0 ? (
          <div className="p-10 text-center">
            <h2 className="font-playfair text-xl font-semibold text-primary">
              No matching enquiries
            </h2>
            <p className="font-inter text-sm text-slate mt-2">
              Try clearing your search or switching the status filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-2 font-inter text-sm font-medium text-primary hover:bg-muted transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/60 font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Firm</th>
                    <th className="px-5 py-3.5">Service</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-inter text-sm">
                  {paginatedEnquiries.map((enquiry) => (
                    <tr
                      key={enquiry.id}
                      onClick={() => openEnquiryDetails(enquiry)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3.5 font-medium text-primary whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{enquiry.name}</span>
                          {enquiry.notification_status === "failed" && (
                            <span
                              title="Email notification failed"
                              className="inline-block w-2 h-2 rounded-full bg-red-500"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {enquiry.email}
                      </td>
                      <td className="px-5 py-3.5 text-slate max-w-[180px] truncate">
                        {enquiry.firm?.trim() || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {enquiry.service?.trim() || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate whitespace-nowrap">
                        {formatPostDate(enquiry.created_at)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <EnquiryStatusBadge status={enquiry.status} />
                      </td>
                      <td
                        className="px-5 py-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEnquiryDetails(enquiry)}
                            aria-label={`View enquiry from ${enquiry.name}`}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-gold hover:text-gold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(enquiry)}
                            aria-label={`Delete enquiry from ${enquiry.name}`}
                            className="inline-flex items-center justify-center rounded-full border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-border">
              {paginatedEnquiries.map((enquiry) => (
                <div key={enquiry.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-inter text-sm font-semibold text-primary truncate">
                        {enquiry.name}
                      </h3>
                      <p className="font-inter text-xs text-slate truncate">
                        {enquiry.email}
                      </p>
                    </div>
                    <EnquiryStatusBadge status={enquiry.status} />
                  </div>

                  <div className="font-inter text-xs text-slate flex flex-wrap gap-x-3 gap-y-1">
                    {enquiry.firm && <span>{enquiry.firm}</span>}
                    {enquiry.service && <span>{enquiry.service}</span>}
                    <span>{formatPostDate(enquiry.created_at)}</span>
                    {enquiry.notification_status === "failed" && (
                      <span className="text-red-700 font-medium">
                        Email notification failed
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEnquiryDetails(enquiry)}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3.5 py-1.5 font-inter text-xs font-semibold text-primary hover:border-gold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(enquiry)}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 font-inter text-xs font-medium text-red-700 hover:bg-red-100 ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-border flex flex-wrap items-center justify-between gap-3 font-inter text-xs text-slate">
                <span>
                  Page {currentPage} of {totalPages} ({filteredEnquiries.length}{" "}
                  enquiries)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-primary hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-primary hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Enquiry Detail Modal */}
      {selectedEnquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/45 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-detail-title"
          onClick={() => setSelectedEnquiry(null)}
        >
          <div
            className="w-full max-w-2xl bg-card rounded-2xl border border-border shadow-elegant-lg overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border bg-muted/50 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="enquiry-detail-title"
                    className="font-playfair text-xl sm:text-2xl font-bold text-primary"
                  >
                    {selectedEnquiry.name}
                  </h2>
                  <EnquiryStatusBadge status={selectedEnquiry.status} />
                  <NotificationStatusBadge
                    status={selectedEnquiry.notification_status}
                  />
                </div>
                <p className="font-inter text-xs text-muted-foreground mt-1">
                  Submitted {formatDateTime(selectedEnquiry.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                aria-label="Close enquiry details"
                className="p-1.5 rounded-lg border border-border bg-background text-slate hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {isLoadingDetail && (
                <p className="font-inter text-xs text-muted-foreground flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Syncing latest enquiry details...
                </p>
              )}

              {detailError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-inter text-sm text-red-800"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                  <span>{detailError}</span>
                </div>
              )}

              {detailSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 font-inter text-sm text-emerald-900"
                >
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                  <span>{detailSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                  <p className="font-inter text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Email
                  </p>
                  <a
                    href={`mailto:${selectedEnquiry.email}`}
                    className="mt-1 inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary hover:text-gold break-all"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0 text-gold" />
                    {selectedEnquiry.email}
                  </a>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                  <p className="font-inter text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Firm / Company
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary">
                    <Building2 className="w-3.5 h-3.5 shrink-0 text-gold" />
                    {selectedEnquiry.firm?.trim() || "Not provided"}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3.5 sm:col-span-2">
                  <p className="font-inter text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Requested Service
                  </p>
                  <p className="mt-1 font-inter text-sm font-medium text-primary">
                    {selectedEnquiry.service?.trim() || "Not specified"}
                  </p>
                </div>
              </div>

              <div>
                <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Message
                </p>
                <div className="rounded-xl border border-border bg-muted/40 p-4 font-inter text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words">
                  {selectedEnquiry.message}
                </div>
              </div>

              {/* Status Controls */}
              <div className="pt-2 border-t border-border space-y-3">
                <p className="font-inter text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Update Status
                </p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { status: "new", label: "Mark as New" },
                      { status: "contacted", label: "Mark as Contacted" },
                      { status: "resolved", label: "Mark as Resolved" },
                    ] as const
                  ).map((btn) => {
                    const isCurrent = selectedEnquiry.status === btn.status;
                    return (
                      <button
                        key={btn.status}
                        type="button"
                        disabled={
                          isCurrent ||
                          Boolean(updatingStatus) ||
                          isRetryingEmail
                        }
                        onClick={() =>
                          handleStatusUpdate(selectedEnquiry.id, btn.status)
                        }
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-inter text-xs font-semibold transition-colors disabled:opacity-55 disabled:cursor-not-allowed",
                          isCurrent
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-background text-primary hover:border-gold hover:text-gold"
                        )}
                      >
                        {updatingStatus === btn.status && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${selectedEnquiry.email}?subject=${encodeURIComponent(
                    "Re: Your enquiry to Virti Shah CPA"
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 font-inter text-xs font-semibold text-primary-foreground hover:bg-navy-light transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Reply via Email
                </a>

                {selectedEnquiry.notification_status !== "sent" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRetryNotification(selectedEnquiry.id)
                    }
                    disabled={isRetryingEmail || Boolean(updatingStatus)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 font-inter text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors disabled:opacity-60"
                  >
                    {isRetryingEmail ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Retrying...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry Email Notification
                      </>
                    )}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDeleteTarget(selectedEnquiry)}
                disabled={Boolean(updatingStatus) || isRetryingEmail}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 font-inter text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <DeleteEnquiryDialog
          open={Boolean(deleteTarget)}
          enquiryId={deleteTarget.id}
          senderName={deleteTarget.name}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(deletedId) => {
            setEnquiries((prev) =>
              prev.filter((item) => item.id !== deletedId)
            );
            if (selectedEnquiry?.id === deletedId) {
              setSelectedEnquiry(null);
            }
            setDeleteTarget(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
