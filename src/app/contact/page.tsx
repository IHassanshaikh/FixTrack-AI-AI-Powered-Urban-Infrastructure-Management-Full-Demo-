import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ContactForm } from "@/components/shared/contact-form";
import { getCurrentUser, getHomeForRole } from "@/lib/auth-helpers";

export default async function ContactPage() {
  const user = await getCurrentUser();
  return (
    <div className="min-h-screen bg-[#FAF9F7]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        dashboardHref={user ? getHomeForRole(user.role) : undefined}
      />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-red-600">
          Contact Us
        </p>
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Get in touch with FixTrack AI</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Questions about onboarding a municipal department, citizen reporting, or technical support?
          Send us a message below.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            {[
              { icon: MapPin, label: "Office", value: "Civic Tech Center, Connaught Place, New Delhi 110001" },
              { icon: Mail, label: "Email", value: "support@fixtrack.local" },
              { icon: Phone, label: "Helpline", value: "+91 11 4000 0100" },
              { icon: Clock, label: "Hours", value: "Mon–Sat, 9:00 AM – 6:00 PM IST" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">{item.label}</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">{item.value}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            <ContactForm />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
