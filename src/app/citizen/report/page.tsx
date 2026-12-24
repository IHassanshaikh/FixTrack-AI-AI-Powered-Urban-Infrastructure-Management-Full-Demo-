import { requireRole } from "@/lib/auth-helpers";
import { PageHeader } from "@/components/shared/page-header";
import { ComplaintForm } from "@/components/complaints/complaint-form";

export default async function ReportComplaintPage() {
  await requireRole("CITIZEN");
  return (
    <div>
      <PageHeader
        title="Report Infrastructure Problem"
        description="Complete the 5 steps below. AI detection assists with category and severity before you submit."
      />
      <ComplaintForm />
    </div>
  );
}
