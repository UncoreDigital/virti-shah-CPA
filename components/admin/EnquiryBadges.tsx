import type {
  EnquiryStatus,
  NotificationStatus,
} from "@/lib/supabase/types";

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-inter text-xs font-medium text-emerald-800 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
        Resolved
      </span>
    );
  }

  if (status === "contacted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-inter text-xs font-medium text-sky-800 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
        Contacted
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-inter text-xs font-medium text-amber-800 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      New
    </span>
  );
}

export function NotificationStatusBadge({
  status,
}: {
  status: NotificationStatus;
}) {
  if (status === "sent") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-inter text-xs font-medium text-emerald-800 whitespace-nowrap">
        Email Sent
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 font-inter text-xs font-medium text-red-800 whitespace-nowrap">
        Email Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-muted px-2.5 py-0.5 font-inter text-xs font-medium text-slate whitespace-nowrap">
      Email Pending
    </span>
  );
}
