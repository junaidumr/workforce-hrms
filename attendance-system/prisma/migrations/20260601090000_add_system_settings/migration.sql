-- CreateTable
CREATE TABLE "SystemSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "companyName" TEXT NOT NULL DEFAULT 'WorkForce HRMS',
    "companyAddress" TEXT,
    "companyLogoUrl" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Karachi',
    "workStartHour" INTEGER NOT NULL DEFAULT 9,
    "workStartMinute" INTEGER NOT NULL DEFAULT 0,
    "workEndHour" INTEGER NOT NULL DEFAULT 17,
    "workEndMinute" INTEGER NOT NULL DEFAULT 0,
    "lateGraceMinutes" INTEGER NOT NULL DEFAULT 15,
    "emailAlertsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailOnLeaveRequest" BOOLEAN NOT NULL DEFAULT true,
    "emailOnLateArrival" BOOLEAN NOT NULL DEFAULT true,
    "emailOnLeaveApproved" BOOLEAN NOT NULL DEFAULT true,
    "smsRemindersEnabled" BOOLEAN NOT NULL DEFAULT false,
    "smsReminderMinutesBefore" INTEGER NOT NULL DEFAULT 30,
    "passwordMinLength" INTEGER NOT NULL DEFAULT 8,
    "passwordRequireUppercase" BOOLEAN NOT NULL DEFAULT true,
    "passwordRequireNumber" BOOLEAN NOT NULL DEFAULT true,
    "passwordRequireSpecial" BOOLEAN NOT NULL DEFAULT false,
    "require2faForAdmins" BOOLEAN NOT NULL DEFAULT false,
    "sessionTimeoutMinutes" INTEGER NOT NULL DEFAULT 480,
    "allowRemoteCheckIn" BOOLEAN NOT NULL DEFAULT true,
    "autoMarkAbsentAfterHours" INTEGER NOT NULL DEFAULT 4,
    "maxLeaveDaysPerRequest" INTEGER NOT NULL DEFAULT 30,
    "defaultAnnualLeaveDays" INTEGER NOT NULL DEFAULT 15,
    "defaultSickLeaveDays" INTEGER NOT NULL DEFAULT 5,
    "auditLogRetentionDays" INTEGER NOT NULL DEFAULT 90,
    "webhookUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- Seed default settings row
INSERT INTO "SystemSettings" ("id", "updatedAt") VALUES ('default', CURRENT_TIMESTAMP);
