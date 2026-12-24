"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, CheckCircle2, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

const DEMO_ACCOUNTS = [
  { label: "Citizen (Delhi)", email: "rohan.verma@fixtrack.local", pass: "citizen123" },
  { label: "Citizen (Mumbai)", email: "priya.nair@fixtrack.local", pass: "citizen123" },
  { label: "Citizen (Ahmedabad)", email: "arjun.patel@fixtrack.local", pass: "citizen123" },
  { label: "Municipal Officer", email: "officer@fixtrack.local", pass: "admin123" },
  { label: "Maintenance Crew", email: "worker@fixtrack.local", pass: "worker123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function doLogin(targetEmail: string, targetPassword: string) {
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: targetEmail,
        password: targetPassword,
        redirect: false,
      });
      if (res?.error) {
        toast.error("Invalid email or password.");
        setLoading(false);
        return;
      }

      const sessionRes = await fetch("/api/auth/session");
      const session = await sessionRes.json();
      const role = session?.user?.role;
      const dest =
        role === "MUNICIPAL"
          ? "/municipal"
          : role === "MAINTENANCE"
            ? "/maintenance"
            : "/citizen";

      toast.success("Welcome back to FixTrack AI!");
      router.push(dest);
      router.refresh();
    } catch {
      toast.error("Could not sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#FAF9F7] lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="hidden flex-col justify-between bg-[#0F172A] p-12 text-white lg:flex">
        <div className="inline-block w-fit rounded-xl bg-white px-3.5 py-2">
          <BrandLogo href="/" size="md" />
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-bold leading-tight">
            Report civic hazards. <span className="text-red-400">Track real repairs.</span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            One platform connecting citizens, municipal officers, and maintenance crews with Gemini
            AI image detection, radius clustering, and verified before/after resolution.
          </p>
          <ul className="space-y-3 text-sm text-slate-200">
            {[
              "Real-time community feed with likes, comments & reshares",
              "Deterministic 0–100 priority scoring for fair triage",
              "100% local SQLite database with full audit trail",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-red-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} FixTrack AI — Citizen Infrastructure
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-center lg:text-left">
            <div className="mb-4 flex justify-center lg:hidden">
              <BrandLogo href="/" size="md" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
            <p className="mt-1 text-sm text-slate-500">
              Access your citizen, municipal, or maintenance workspace.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              doLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              One-Click Profile Sign-in
            </p>
            <div className="grid gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    doLogin(acc.email, acc.pass);
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-red-300 hover:bg-red-50"
                >
                  <span className="font-semibold text-slate-800">{acc.label}</span>
                  <span className="font-mono text-[11px] text-slate-500">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            New citizen?{" "}
            <Link href="/register" className="font-semibold text-red-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
