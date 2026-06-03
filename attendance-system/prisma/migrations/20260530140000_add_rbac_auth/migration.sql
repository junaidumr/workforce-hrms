-- RBAC & Auth migration (applied via db push in dev; kept for migration history)

-- CreateEnum
CREATE TYPE "SystemRole" AS ENUM ('ADMIN', 'MANAGER', 'EMPLOYEE');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LEAVE_REQUEST', 'LEAVE_APPROVED', 'LEAVE_REJECTED', 'LATE_ARRIVAL', 'SYSTEM');

-- AlterEnum
ALTER TYPE "AuditType" ADD VALUE 'AUTH';
ALTER TYPE "AuditType" ADD VALUE 'USER';

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN "passwordHash" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Employee" ADD COLUMN "systemRole" "SystemRole" NOT NULL DEFAULT 'EMPLOYEE';
ALTER TABLE "Employee" ADD COLUMN "address" TEXT;
ALTER TABLE "Employee" ALTER COLUMN "passwordHash" DROP DEFAULT;
ALTER TABLE "Employee" DROP COLUMN IF EXISTS "isPortalUser";

-- AlterTable
ALTER TABLE "AttendanceRecord" ADD COLUMN "checkInAt" TIMESTAMP(3);
ALTER TABLE "AttendanceRecord" ADD COLUMN "checkOutAt" TIMESTAMP(3);
ALTER TABLE "AttendanceRecord" ADD COLUMN "checkInIp" TEXT;

-- AlterTable
ALTER TABLE "LeaveRequest" ADD COLUMN "reason" TEXT;
ALTER TABLE "LeaveRequest" ADD COLUMN "reviewedById" TEXT;
ALTER TABLE "LeaveRequest" ADD COLUMN "reviewNote" TEXT;

-- CreateTable
CREATE TABLE "EmployeeRemark" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmployeeRemark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeRemark" ADD CONSTRAINT "EmployeeRemark_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeRemark" ADD CONSTRAINT "EmployeeRemark_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
