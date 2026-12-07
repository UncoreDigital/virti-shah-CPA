"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SignOutButton({
  className,
}: {
  className?: string;
}) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  return (
    <form
      action="/api/admin/logout"
      method="POST"
      onSubmit={() => setIsSigningOut(true)}
      className={cn("w-full", className)}
    >
      <button
        type="submit"
        disabled={isSigningOut}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 font-inter text-sm font-medium text-primary hover:bg-muted hover:border-primary/30 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSigningOut ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Signing out...</span>
          </>
        ) : (
          <>
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </>
        )}
      </button>
    </form>
  );
}
