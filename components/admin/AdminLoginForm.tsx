"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { site } from "@/lib/site";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthErrorMessage(error: {
  message?: string;
  status?: number;
}): string {
  const message = error.message?.toLowerCase() ?? "";

  if (message.includes("invalid login credentials")) {
    return "Invalid email or password. Please check your credentials and try again.";
  }

  if (message.includes("email not confirmed")) {
    return "Your account email has not been confirmed. Please contact an administrator.";
  }

  if (error.status === 429 || message.includes("too many requests")) {
    return "Too many sign-in attempts. Please wait a moment and try again.";
  }

  return error.message || "Unable to sign in. Please try again.";
}

export default function AdminLoginForm({
  initialError = "",
}: {
  initialError?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const submittingRef = useRef(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) {
      return;
    }

    setErrorMsg("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg(
        "Authentication is not configured. Please verify the Supabase environment variables."
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMsg(getAuthErrorMessage(error));
        submittingRef.current = false;
        setIsSubmitting(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMsg(
        "Unable to reach the authentication service. Please check your connection and try again."
      );
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2.5 sm:py-3 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent transition disabled:opacity-60";

  return (
    <main className="min-h-dvh w-full bg-muted bg-line-grid flex flex-col px-4 py-6 sm:px-6 sm:py-8">
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="bg-card rounded-2xl shadow-elegant-lg border border-border overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-navy" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center mb-6">
              <Image
                src={site.logo}
                alt={site.name}
                width={176}
                height={58}
                priority
                className="h-11 sm:h-12 w-auto object-contain mb-4"
              />
              <span className="font-inter text-xs font-semibold uppercase tracking-widest text-gold mb-1.5">
                Blog Administration
              </span>
              <h1 className="font-playfair text-2xl sm:text-3xl font-bold text-primary">
                Admin Sign In
              </h1>
              <p className="font-inter text-sm text-slate mt-1.5">
                Sign in with your administrator credentials to manage Insights
                articles.
              </p>
            </div>

            {errorMsg && (
              <div
                id="login-error"
                role="alert"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-inter text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
              aria-describedby={errorMsg ? "login-error" : undefined}
            >
              <div>
                <label
                  htmlFor="admin-email"
                  className="block font-inter text-sm font-medium text-primary mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errorMsg)}
                    placeholder="admin@virtishahcpa.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-inter text-sm font-medium text-primary mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errorMsg)}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isSubmitting}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-primary transition-colors disabled:opacity-60"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-inter text-sm font-semibold text-primary-foreground hover:bg-navy-light shadow-elegant transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-border flex flex-col items-center gap-2.5 text-center">
              <p className="font-inter text-xs text-muted-foreground">
                Access is restricted to authorized {site.name} administrators.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-inter text-xs font-medium text-primary hover:text-gold transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to website
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
