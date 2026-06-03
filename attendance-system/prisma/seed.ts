import {
  AttendanceStatus,
  AuditType,
  EmployeeStatus,
  LeaveStage,
  PrismaClient,
  SystemRole,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function hash(p: string) {
  return bcrypt.hashSync(p, 12);
}

const PHOTOS = {
  sarahJenkins:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCfuZis_TXff8HYYjqEB67h7wus6yJqO2k2Xy6Xt47OyJKqkc80PxDSmUt26rSfc3NZaGGD8U0l5kq7IAV9idClLq0A-a8YBJuu9Inv2snvQJ2lMSbKkicpEygrfcsvUEgGrv6Cvjjz39j5iIIX0Gk0QxRb0t8T2vNPkEUovu7-Ecf-TqlUyrvt7cg0jw9SBhH1Zmto-TCdzUh3HKPqhjun-NsXl7z3AxlVB_qU4Mt47f1cT9RYz9v8-xKDpK-4ryBoJQeBwfpgZBY",
  marcusThorne:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBgykLoj_xeHbjKMkoLP3Utgn1XzqXrrqfqH4V3lPvnT0T8I8FQ47SNr1lVIEXTUduaCqU5VCdqaN59MXteEyrYLwjUD0Mpx1o9La9MLVISZLR22U63YGOKN9oJDSF9Rhzc7Xx7RpFrAN5ElQdghPvGLdKo3Dq_1FOZdjOJzvg5ZMP7yE5o-lThEkwMkzRH4hmH7_hgVyNQiYk5uM3gVk2BmnbirmFQxfYC2TS6eeIWQXSCXHm8NaVxToBYnyxA1B3Kdow0ZfrkqK8",
  elenaRodriguez:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBXlvyDemUzcKZiNvW3_HjeUMME6bGPeOBeQxtdJvFNyiWLkcBN4L-zR74KgdRfBVYwrETPQlOvhfNWc7-XJAnFHFSSLpqi3zRa5ePuAIg-pCuiD9AlHPapovVbDy_PKL5WJoZ3zkMByYxITl4-8b3heWs0iZZ6qE3lstRVz00p-qNZLo-X21t7Nk1H-dPlFvHEzP9TK2ii4aOYZsKUP8d1X9df4-BvE3k5AAWgh5Jt6NodFXa6VnzzTWaR_3tTB-XEoC3ISPE75Po",
  davidChen:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCCgBx1Y9V0KpfUakPHqptylCxy--kGx00rqFRH3FH_KnoxSTtvqxK6W3N0gbUPR4Qb3v61iqKYFFicTijxVSUpzwqSrYosdazkCP3Gidg1_AIA45kcIpX3rV4PTVtj2xu_z9oorHr1KsO_7mNltJiqmBIuHoE1iDm6_8ja0nUUq9QCMwc2kp90Tci8H-r16RwxuwvhGAcJDqfV9OlBe5wpnifug72Qc7GSwbf3_RX6JlMix1NBIEeCJeihkJirtpDWcNXYyy_8pi4",
  alexRivera:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAJ3SrK-QwE6PXQ-NL_ip41kJxRk9tlO7POiem6_JQCFuSJyiG0zSpXkbqaT56IWXnOJtvmFOwY6N4Ioz8ot0Imeq6h8PB-yUe1q6qEf7RenbJCIsHjMqR7ZvyJMqjEcTDU--QPb005a6jBfyaHhcpjyxw0rI_P5A14veb2LHK86BJeg4KMGaoX2CWNQI6AZBbmu0_LAVNBk4XSc4yuXLqVwdMwRn44AQr8QIqkaURf7OZmck1ZhfLn00FmpwhOI_m_cXHvVfuLzg0",
  markThompson:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBUR1Hs8VMqo5J-_lm6UBKprAieV2N8z77oCsPvTCBwQFJoLMm1DkXZM16Wg3ismgza7L4el_fhUfj69vRSnMzNo9g9rXrEjRBjCfN1tQ_Zph49IM55zheE3gEXk3mUBa_5Eb8zDZOxnWZImJTi-yph1MyM7Yk6TE7HIE8oCEPM4F2KbQ3gx01Za4JUlGL7kD1H4lf6am7vbrTZREXwXyhv6FjMEUk27EBXONVG66LJNvSMNwPHRYnDTQ8MPFF7uJj_K-MeCRGylyU",
  jessicaWu:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAyYSqu9vGRXqfzHD_QYD65LXKv1aIs8HzN7BkSn5rpgyEIVsrodYT7NSD4367YWST1Dh1MW2x7A5yEg54N5lXxYBNSqgpmGqQpVuqPQiu3UWTMiHrKes2VjSbEXON3j3yTmGBSXRoh1DOmDKhGiysTA-Qu052vem_4w9isC-UtNP-FUim9lMF0WQgOF88M72NBwWkv3TDiLIsydg1k5FP3mYV0zFJ3OT5xFAQrtSI2OBCDZ54pUTHWp5MFXjSiOjueuatoCnsbJ0Q",
  sarahChen:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuApb2zPELYfvODmdvoVzD849jhM9oTGSE7xpLZoRE_sG_YA4_-kPRnof_mfzgMtd_6aXjxFZxEBEUjAKcrJT-OHuH-kLUVEN2fb09niDjUq6KjUYud3cXAWPkj6do2OlT8j0W7ilkXIwaqHkp3-521T94AVb15aOFnRq8H2OHjhkROpNKWrprbEPgu6-GHtA7zeaMkkQT6DMWiXKLw4WaDtHEpHT0Rew-nHMYte2TOnHo-1emb2wcagkkFaWwaVLZO9ToFyFzAn5QE",
  marcusWright:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDfb1CxNVeOsrCTxbMOz5rJ1ThYVGtZdWssJx4grc53KfJjJ_SzG1hCMYTALeZWsZpR6fbIwrNbsLF2bNuPFEOLPkcHR-oDXPHM74j-rXxEktcTY9hxL6jmCFdpRwKKkKPfGMKMzYIbqjMSvT5clsFLYQlfkTdUmwWUIBC0QlBCmsO1NL5GXf1BEkoP8MQYUE1TpNMlGTJafd8Z8aMFgImsgcF2iVnGqbwlRRYn9Y-boLVIqwLk2F12pFw9liiw2dRzNcv-b4rMIiA",
  sarahSmith:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCbeQEsNUhD39-_RCxb2UlGPwVJhIvfLjUSVeyb-k4cqk_G5LIQR08WKE1nHn6p_MSgDEpu_DGSafPXmGU4n06QxgCWzmLyIPC_OrDas3FWHxRAhbl6hLkX0p4r3pIoxD44y0pTDDQaMHJ3MvwomuZTkTA5-I2eqNPisVFkEIJq0K2W2dLf6mNZ6t4NWOgFhlgPzTDMXYsUqd5GARb1VIxJQAbierkUj6fDKkmTt-ZU3vgLGUL8mOKbiaTt5P4_bLUi9sy3GzrTL7g",
  johnDoe:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuB65mpl7v80cOr4EYeNUHOEBL-soobvKxO4jvgJAp2Z0qGt1YwbBLvkZ6LpYJQtCyqnKqHGMSRzuwhY9x6bnuYg0FyWadKRqt0B2G6BT_SGhyEbD02bT7cjsPm_gaxnXs9-jbQ4c86UJqSMFgF2s7M5p3XgkNTIz9fb8DxDN3f2zlswtIhYB_JnQdiVfT1zlA4ykExdszsvE2_GXBbJicXh-DD6FvlEuso5Jj_m3kOanLUNlAzTCzDQx5q69pynsnujC8z6ubR61bk",
  portalUser:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAPSUSwzM1NWPkqOu5pSmOM7ozK3KBqd2T9IUjZ3_WKlVFwxvByI6IMG4a6Lyp0T0BNs8CCCAiFZbK11_z4_x3Lx-quVb-95cTna-X1FZC6jJy-s7guS7Ko8CvM9Orc0YihBLwOFqI2s5tcI_utEoZbr34faqxHqizqMaNDBi_alZuR2C_0kpbEiU5k16tmPr2u7diZ99NM4juE0_6f71vXpOKD5pV0WZNPJMoX3ZlLGMQl3Jp88xHamu66aC7rKeFYjbbhhmxwaCw",
};

async function main() {
  await prisma.notification.deleteMany();
  await prisma.employeeRemark.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.superAdmin.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.leaveBalance.deleteMany();
  await prisma.leavePolicy.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();

  await prisma.systemSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      companyName: "WorkForce HRMS",
      companyAddress: "123 Business Park, Suite 400",
      timezone: "Asia/Karachi",
    },
    update: {
      companyName: "WorkForce HRMS",
      companyAddress: "123 Business Park, Suite 400",
      timezone: "Asia/Karachi",
    },
  });

  await prisma.holiday.createMany({
    data: [
      { name: "New Year's Day", date: new Date("2026-01-01"), isRecurring: true },
      { name: "Independence Day", date: new Date("2026-08-14"), isRecurring: true },
      { name: "Company Founders Day", date: new Date("2026-06-15"), isRecurring: false },
    ],
  });

  const departments = await Promise.all([
    prisma.department.create({ data: { name: "Engineering" } }),
    prisma.department.create({ data: { name: "Design & Product" } }),
    prisma.department.create({ data: { name: "Human Resources" } }),
    prisma.department.create({ data: { name: "Finance" } }),
    prisma.department.create({ data: { name: "Marketing" } }),
    prisma.department.create({ data: { name: "Sales" } }),
  ]);

  const deptMap = Object.fromEntries(departments.map((d) => [d.name, d.id]));

  const ownerPwd = hash(process.env.OWNER_PASSWORD ?? "SuperAdmin@123");
  const managerPwd = hash("Manager@123");
  const employeePwd = hash("Employee@123");

  await prisma.superAdmin.create({
    data: {
      email: "superadmin@workforce.io",
      passwordHash: ownerPwd,
      name: "Super Admin",
      isActive: true,
    },
  });

  await prisma.employee.createMany({
    data: [
      {
        id: "1024",
        name: "Sarah Jenkins",
        role: "Lead Product Designer",
        email: "s.jenkins@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.sarahJenkins,
        phone: "+1 (555) 012-3456",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2022-01-12"),
        performanceScore: 88,
        departmentId: deptMap["Design & Product"],
      },
      {
        id: "1089",
        name: "Marcus Thorne",
        role: "Senior Software Engineer",
        email: "m.thorne@workforce.io",
        passwordHash: managerPwd,
        systemRole: SystemRole.MANAGER,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.marcusThorne,
        phone: "+1 (555) 012-3457",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2021-06-15"),
        performanceScore: 91,
        departmentId: deptMap["Engineering"],
      },
      {
        id: "1002",
        name: "Elena Rodriguez",
        role: "HR Director",
        email: "e.rodriguez@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.elenaRodriguez,
        phone: "+1 (555) 012-3458",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2020-03-01"),
        performanceScore: 95,
        departmentId: deptMap["Human Resources"],
      },
      {
        id: "1142",
        name: "David Chen",
        role: "Financial Analyst",
        email: "d.chen@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ON_LEAVE,
        photo: PHOTOS.davidChen,
        phone: "+1 (555) 012-3459",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2021-09-20"),
        performanceScore: 85,
        departmentId: deptMap["Finance"],
      },
      {
        id: "1055",
        name: "Alex Rivera",
        role: "Software Engineer",
        email: "a.rivera@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.alexRivera,
        phone: "+1 (555) 012-3460",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2022-04-10"),
        performanceScore: 92,
        departmentId: deptMap["Engineering"],
        managerId: "1089",
      },
      {
        id: "1101",
        name: "Mark Thompson",
        role: "UI Designer",
        email: "m.thompson@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.markThompson,
        phone: "+1 (555) 012-3461",
        location: "Remote",
        employmentType: "Full-Time",
        joinedAt: new Date("2023-02-01"),
        performanceScore: 78,
        departmentId: deptMap["Design & Product"],
      },
      {
        id: "1120",
        name: "Jessica Wu",
        role: "Backend Engineer",
        email: "j.wu@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.jessicaWu,
        phone: "+1 (555) 012-3462",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2021-11-05"),
        performanceScore: 90,
        departmentId: deptMap["Engineering"],
        managerId: "1089",
      },
      {
        id: "1150",
        name: "Sarah Chen",
        role: "Senior Engineer",
        email: "s.chen@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.sarahChen,
        phone: "+1 (555) 012-3463",
        location: "Remote",
        employmentType: "Full-Time",
        joinedAt: new Date("2020-08-15"),
        performanceScore: 93,
        departmentId: deptMap["Engineering"],
      },
      {
        id: "1160",
        name: "Marcus Wright",
        role: "Account Manager",
        email: "m.wright@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.marcusWright,
        phone: "+1 (555) 012-3464",
        location: "New York Office",
        employmentType: "Full-Time",
        joinedAt: new Date("2019-05-20"),
        performanceScore: 87,
        departmentId: deptMap["Sales"],
      },
      {
        id: "1170",
        name: "Sarah Smith",
        role: "Software Engineer",
        email: "s.smith@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.sarahSmith,
        phone: "+1 (555) 012-3465",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2022-07-01"),
        performanceScore: 89,
        departmentId: deptMap["Engineering"],
      },
      {
        id: "1180",
        name: "John Doe",
        role: "Sales Representative",
        email: "j.doe@workforce.io",
        passwordHash: employeePwd,
        systemRole: SystemRole.EMPLOYEE,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.johnDoe,
        phone: "+1 (555) 012-3466",
        location: "Chicago Office",
        employmentType: "Full-Time",
        joinedAt: new Date("2023-01-10"),
        performanceScore: 82,
        departmentId: deptMap["Sales"],
      },
      {
        id: "1190",
        name: "Michael Scott",
        role: "VP of Operations",
        email: "m.scott@workforce.io",
        passwordHash: managerPwd,
        systemRole: SystemRole.MANAGER,
        status: EmployeeStatus.ACTIVE,
        photo: PHOTOS.portalUser,
        phone: "+1 (555) 012-3467",
        location: "San Francisco HQ",
        employmentType: "Full-Time",
        joinedAt: new Date("2018-01-01"),
        performanceScore: 94,
        departmentId: deptMap["Human Resources"],
      },
    ],
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.attendanceRecord.createMany({
    data: [
      {
        employeeId: "1055",
        date: today,
        checkIn: "09:02 AM",
        status: AttendanceStatus.ON_TIME,
        hours: "07:42",
        location: "HQ Lab 3",
      },
      {
        employeeId: "1024",
        date: today,
        checkIn: "09:45 AM",
        status: AttendanceStatus.LATE,
        hours: "06:59",
        location: "Remote",
        isRemote: true,
      },
      {
        employeeId: "1101",
        date: today,
        checkIn: null,
        status: AttendanceStatus.ABSENT,
        hours: "00:00",
      },
      {
        employeeId: "1120",
        date: today,
        checkIn: "08:30 AM",
        status: AttendanceStatus.ON_TIME,
        hours: "09:00",
        location: "San Francisco HQ",
      },
      {
        employeeId: "1089",
        date: today,
        checkIn: "08:55 AM",
        status: AttendanceStatus.ON_TIME,
        hours: "08:15",
        location: "San Francisco HQ",
      },
      {
        employeeId: "1170",
        date: today,
        checkIn: "08:55 AM",
        status: AttendanceStatus.ON_TIME,
        hours: "08:00",
        location: "San Francisco HQ",
      },
      {
        employeeId: "1142",
        date: today,
        checkOut: "04:12 PM",
        status: AttendanceStatus.ON_TIME,
        hours: "08:00",
        location: "HQ Main",
      },
    ],
  });

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  for (let day = 1; day < today.getDate(); day++) {
    const date = new Date(today.getFullYear(), today.getMonth(), day);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    await prisma.attendanceRecord.create({
      data: {
        employeeId: "1055",
        date,
        checkIn: day % 5 === 0 ? "09:30 AM" : "08:55 AM",
        status: day % 5 === 0 ? AttendanceStatus.LATE : AttendanceStatus.ON_TIME,
        hours: "08:00",
        location: "San Francisco HQ",
      },
    });
  }

  await prisma.leaveRequest.createMany({
    data: [
      {
        employeeId: "1150",
        type: "Vacation",
        startDate: new Date("2023-10-24"),
        endDate: new Date("2023-10-28"),
        days: 5,
        stage: LeaveStage.HR_REVIEW,
      },
      {
        employeeId: "1160",
        type: "Sick Leave",
        startDate: new Date("2023-10-20"),
        endDate: new Date("2023-10-21"),
        days: 2,
        stage: LeaveStage.FINANCE,
      },
      {
        employeeId: "1101",
        type: "Vacation",
        startDate: today,
        endDate: new Date(today.getTime() + 2 * 86400000),
        days: 3,
        stage: LeaveStage.MANAGER,
      },
      {
        employeeId: "1024",
        type: "Vacation",
        startDate: today,
        endDate: new Date(today.getTime() + 86400000),
        days: 2,
        stage: LeaveStage.MANAGER,
      },
    ],
  });

  await prisma.leaveBalance.createMany({
    data: [
      { employeeId: "1055", type: "Annual Leave", used: 3, total: 15 },
      { employeeId: "1055", type: "Sick Leave", used: 2, total: 5 },
    ],
  });

  await prisma.leavePolicy.createMany({
    data: [
      { content: "Annual leave must be requested 2 weeks in advance.", sortOrder: 1 },
      { content: "Sick leave requires a medical certificate after 3 days.", sortOrder: 2 },
      { content: "Unused leave carries over up to 5 days per year.", sortOrder: 3 },
    ],
  });

  const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000);
  const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);

  await prisma.auditLog.createMany({
    data: [
      {
        employeeId: "1170",
        name: "Sarah Smith",
        action: "checked in at",
        time: "08:55 AM",
        dept: "Engineering",
        type: AuditType.CHECKIN,
        createdAt: twoMinAgo,
      },
      {
        employeeId: "1180",
        name: "John Doe",
        action: "applied for",
        detail: "Sick Leave",
        dept: "Sales",
        type: AuditType.LEAVE,
        createdAt: fifteenMinAgo,
      },
      {
        name: "System Alert",
        action: "3 Missing check-ins",
        time: "08:30 AM",
        type: AuditType.ALERT,
        createdAt: new Date(Date.now() - 60 * 60 * 1000),
      },
      {
        employeeId: "1024",
        name: "Sarah Jenkins",
        action: "checked in",
        time: "09:45 AM",
        dept: "Marketing",
        type: AuditType.CHECKIN,
        createdAt: new Date(Date.now() - 30 * 60 * 1000),
      },
      {
        employeeId: "1142",
        name: "David Chen",
        action: "checked out",
        time: "04:12 PM",
        dept: "Finance",
        type: AuditType.CHECKIN,
        createdAt: new Date(Date.now() - 45 * 60 * 1000),
      },
      {
        employeeId: "1055",
        name: "Alex Rivera",
        action: "checked in",
        time: "09:02 AM",
        dept: "Engineering",
        type: AuditType.CHECKIN,
        createdAt: new Date(Date.now() - 20 * 60 * 1000),
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
