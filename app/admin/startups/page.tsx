import { Suspense } from "react";
import { getStartups } from "@/lib/services/adminMetrics";
import { CompaniesTable } from "@/components/admin/companies-table";
import { RunIngestButton } from "@/components/admin/run-ingest-button";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";

export const metadata = { title: "Admin startups" };

async function Startups() {
  const { companies, total } = await getStartups();
  return <CompaniesTable companies={companies} total={total} />;
}

export default function AdminStartupsPage() {
  return (
    <>
      <PageHeader
        title="Startups"
        description="Companies the feed has collected, newest first."
        action={<RunIngestButton />}
      />
      <Suspense fallback={<PanelSkeleton />}>
        <Startups />
      </Suspense>
    </>
  );
}
