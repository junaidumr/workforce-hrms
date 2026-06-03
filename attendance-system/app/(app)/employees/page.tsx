import { Suspense } from "react";
import { EmployeesClient } from "@/components/EmployeesClient";
import {
  getCreateUserFormDefaults,
  getCurrentUser,
  getDepartments,
  getEmployees,
  getManagers,
} from "@/lib/queries";
import { requireRole } from "@/lib/auth";
import { SystemRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  await requireRole([SystemRole.ADMIN, SystemRole.MANAGER]);
  const [employees, currentUser, departments, managers, createUserDefaults] =
    await Promise.all([
      getEmployees(),
      getCurrentUser(),
      getDepartments(),
      getManagers(),
      getCreateUserFormDefaults(),
    ]);

  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center p-12 text-muted-foreground">Loading directory...</div>}>
      <EmployeesClient
        employees={employees}
        userAvatar={currentUser?.photo ?? ""}
        userName={currentUser?.name ?? "U"}
        actorRole={currentUser!.systemRole}
        departments={departments}
        managers={managers}
        createUserDefaults={createUserDefaults}
      />
    </Suspense>
  );
}
