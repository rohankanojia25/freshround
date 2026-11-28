import { Suspense } from "react";
import { getJobs } from "@/lib/services/adminMetrics";
import { JobsList } from "@/components/admin/jobs-list";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";

export const metadata = { title: "Admin jobs" };

async function Jobs() {
  const { runs, generatedAt } = await getJobs();
  return <JobsList runs={runs} now={generatedAt} />;
}

export default function AdminJobsPage() {
  return (
    <>
      <PageHeader
        title="Jobs"
        description="The last 100 runs of the startup feed, matching, follow-ups and digest."
      />
      <Suspense fallback={<PanelSkeleton />}>
        <Jobs />
      </Suspense>
    </>
  );
}
