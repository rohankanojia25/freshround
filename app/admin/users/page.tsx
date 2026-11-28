import { Suspense } from "react";
import { getUsers } from "@/lib/services/adminMetrics";
import { UsersTable } from "@/components/admin/users-table";
import { PageHeader, PanelSkeleton } from "@/components/admin/page-header";

export const metadata = { title: "Admin users" };

async function Users() {
  const users = await getUsers();
  return <UsersTable users={users} />;
}

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader title="Users" description="Everyone who signed up and what they have done so far." />
      <Suspense fallback={<PanelSkeleton />}>
        <Users />
      </Suspense>
    </>
  );
}
