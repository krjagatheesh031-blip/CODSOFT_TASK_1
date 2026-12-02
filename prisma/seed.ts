import {
  PrismaClient,
  Role,
  Gender,
  StudentStatus,
  TeacherStatus,
  AttendanceStatus,
  FeeStatus,
  PaymentMethod,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function calcGrade(pct: number): { grade: string; isPassed: boolean } {
  if (pct >= 90) return { grade: "A+", isPassed: true };
  if (pct >= 80) return { grade: "A", isPassed: true };
  if (pct >= 70) return { grade: "B+", isPassed: true };
  if (pct >= 60) return { grade: "B", isPassed: true };
  if (pct >= 50) return { grade: "C", isPassed: true };
  if (pct >= 40) return { grade: "D", isPassed: true };
  return { grade: "F", isPassed: false };
}

async function main() {
  console.log("Seeding EduManage database...");

  // Clear existing data in safe order
  await prisma.activityLog.deleteMany();
  await prisma.feePayment.deleteMany();
  await prisma.fee.deleteMany();
  await prisma.examResult.deleteMany();
  await prisma.examSubject.deleteMany();
  await prisma.examination.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.classSubject.deleteMany();
  await prisma.student.deleteMany();
  await prisma.class.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.department.deleteMany();
  await prisma.academicYear.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const teacherHash = await bcrypt.hash("Teacher@123", 10);
  const studentHash = await bcrypt.hash("Student@123", 10);

  // 1. Academic Years
  const currentYear = await prisma.academicYear.create({
    data: {
      name: "2026-2027",
      startDate: new Date("2026-01-10"),
      endDate: new Date("2026-12-20"),
      isCurrent: true,
    },
  });

  await prisma.academicYear.create({
    data: {
      name: "2025-2026",
      startDate: new Date("2025-01-10"),
      endDate: new Date("2025-12-20"),
      isCurrent: false,
    },
  });

  // 2. Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@edumanage.edu",
      passwordHash: adminHash,
      name: "Dr. Elena Vance",
      role: Role.ADMIN,
    },
  });

  // 3. Departments
  const deptCS = await prisma.department.create({
    data: {
      code: "CS",
      name: "Computer Science",
      description: "Software engineering, algorithms, AI, and distributed systems.",
      headName: "Dr. Sarah Johnson",
    },
  });

  const deptMath = await prisma.department.create({
    data: {
      code: "MATH",
      name: "Mathematics & Data Science",
      description: "Pure mathematics, statistics, and quantitative modeling.",
      headName: "Prof. Michael Chen",
    },
  });

  const deptEng = await prisma.department.create({
    data: {
      code: "ENG",
      name: "Engineering & Physics",
      description: "Applied physics, electronics, and systems engineering.",
      headName: "Dr. Priya Patel",
    },
  });

  // 4. Teachers (3)
  const teacherDefs = [
    {
      teacherId: "TCH-001",
      fullName: "Dr. Sarah Johnson",
      email: "sarah.johnson@edumanage.edu",
      phone: "+1-555-0101",
      qualification: "Ph.D. in Computer Science",
      subjectSpecialty: "Data Structures & Algorithms",
      departmentId: deptCS.id,
      joiningDate: new Date("2021-08-15"),
      status: TeacherStatus.ACTIVE,
    },
    {
      teacherId: "TCH-002",
      fullName: "Prof. Michael Chen",
      email: "michael.chen@edumanage.edu",
      phone: "+1-555-0102",
      qualification: "M.Sc. in Applied Mathematics",
      subjectSpecialty: "Linear Algebra & Statistics",
      departmentId: deptMath.id,
      joiningDate: new Date("2022-01-10"),
      status: TeacherStatus.ACTIVE,
    },
    {
      teacherId: "TCH-003",
      fullName: "Dr. Priya Patel",
      email: "priya.patel@edumanage.edu",
      phone: "+1-555-0103",
      qualification: "Ph.D. in Applied Physics",
      subjectSpecialty: "Applied Physics & Web Systems",
      departmentId: deptEng.id,
      joiningDate: new Date("2023-03-01"),
      status: TeacherStatus.ACTIVE,
    },
  ];

  const teachers = [];
  for (const t of teacherDefs) {
    const u = await prisma.user.create({
      data: {
        email: t.email,
        passwordHash: teacherHash,
        name: t.fullName,
        role: Role.TEACHER,
      },
    });
    const teacher = await prisma.teacher.create({
      data: {
        ...t,
        userId: u.id,
      },
    });
    teachers.push(teacher);
  }

  // 5. Subjects (5)
  const subjects = await Promise.all([
    prisma.subject.create({
      data: {
        code: "CS101",
        name: "Data Structures & Algorithms",
        credits: 4,
        departmentId: deptCS.id,
        teacherId: teachers[0].id,
      },
    }),
    prisma.subject.create({
      data: {
        code: "CS102",
        name: "Full-Stack Web Engineering",
        credits: 4,
        departmentId: deptCS.id,
        teacherId: teachers[0].id,
      },
    }),
    prisma.subject.create({
      data: {
        code: "MATH101",
        name: "Linear Algebra",
        credits: 3,
        departmentId: deptMath.id,
        teacherId: teachers[1].id,
      },
    }),
    prisma.subject.create({
      data: {
        code: "MATH102",
        name: "Probability & Statistics",
        credits: 3,
        departmentId: deptMath.id,
        teacherId: teachers[1].id,
      },
    }),
    prisma.subject.create({
      data: {
        code: "ENG101",
        name: "Applied Physics & Electronics",
        credits: 4,
        departmentId: deptEng.id,
        teacherId: teachers[2].id,
      },
    }),
  ]);

  // 6. Classes (4)
  const classes = await Promise.all([
    prisma.class.create({
      data: {
        code: "CS-Y1-A",
        name: "B.Sc. Computer Science — Year 1",
        section: "A",
        academicYearId: currentYear.id,
        departmentId: deptCS.id,
        classTeacherId: teachers[0].id,
        capacity: 40,
      },
    }),
    prisma.class.create({
      data: {
        code: "CS-Y2-A",
        name: "B.Sc. Computer Science — Year 2",
        section: "A",
        academicYearId: currentYear.id,
        departmentId: deptCS.id,
        classTeacherId: teachers[0].id,
        capacity: 40,
      },
    }),
    prisma.class.create({
      data: {
        code: "MATH-Y1-A",
        name: "B.Sc. Data Science — Year 1",
        section: "A",
        academicYearId: currentYear.id,
        departmentId: deptMath.id,
        classTeacherId: teachers[1].id,
        capacity: 35,
      },
    }),
    prisma.class.create({
      data: {
        code: "ENG-Y1-A",
        name: "B.Tech. Systems Engineering — Year 1",
        section: "A",
        academicYearId: currentYear.id,
        departmentId: deptEng.id,
        classTeacherId: teachers[2].id,
        capacity: 35,
      },
    }),
  ]);

  // Assign subjects to classes
  const classSubjectPairs = [
    { classId: classes[0].id, subjectId: subjects[0].id, teacherId: teachers[0].id },
    { classId: classes[0].id, subjectId: subjects[1].id, teacherId: teachers[0].id },
    { classId: classes[0].id, subjectId: subjects[2].id, teacherId: teachers[1].id },
    { classId: classes[1].id, subjectId: subjects[0].id, teacherId: teachers[0].id },
    { classId: classes[1].id, subjectId: subjects[1].id, teacherId: teachers[0].id },
    { classId: classes[1].id, subjectId: subjects[3].id, teacherId: teachers[1].id },
    { classId: classes[2].id, subjectId: subjects[2].id, teacherId: teachers[1].id },
    { classId: classes[2].id, subjectId: subjects[3].id, teacherId: teachers[1].id },
    { classId: classes[2].id, subjectId: subjects[0].id, teacherId: teachers[0].id },
    { classId: classes[3].id, subjectId: subjects[4].id, teacherId: teachers[2].id },
    { classId: classes[3].id, subjectId: subjects[2].id, teacherId: teachers[1].id },
  ];

  for (const cs of classSubjectPairs) {
    await prisma.classSubject.create({ data: cs });
  }

  // 7. Students (20)
  const studentNames = [
    "Aarav Sharma",
    "Maya Lin",
    "Liam O'Connor",
    "Zara Al-Mansoor",
    "Noah Williams",
    "Ananya Iyer",
    "Ethan Brooks",
    "Sofia Rodriguez",
    "Lucas Martin",
    "Diya Nair",
    "Oliver Grant",
    "Chloe Kim",
    "Rohan Verma",
    "Isabella Rossi",
    "Benjamin Carter",
    "Meera Krishnan",
    "Daniel Park",
    "Fatima Zahra",
    "Alexander Petrov",
    "Neha Gupta",
  ];

  const students = [];
  for (let i = 0; i < 20; i++) {
    const classIndex = i % 4;
    const assignedClass = classes[classIndex];
    const num = String(i + 1).padStart(3, "0");
    const email = `student${i + 1}@edumanage.edu`;
    const gender = i % 2 === 0 ? Gender.MALE : Gender.FEMALE;
    const status = i === 18 ? StudentStatus.INACTIVE : StudentStatus.ACTIVE;

    const u = await prisma.user.create({
      data: {
        email,
        passwordHash: studentHash,
        name: studentNames[i],
        role: Role.STUDENT,
      },
    });

    const admissionMonth = (i % 6) + 1;
    const student = await prisma.student.create({
      data: {
        studentId: `STU-2026-${num}`,
        userId: u.id,
        fullName: studentNames[i],
        email,
        phone: `+1-555-02${String(i + 10).padStart(2, "0")}`,
        dateOfBirth: new Date(2005 + (i % 3), i % 12, (i % 27) + 1),
        gender,
        address: `${100 + i * 12} University Ave, Academic District`,
        classId: assignedClass.id,
        departmentId: assignedClass.departmentId,
        admissionDate: new Date(2026, admissionMonth - 1, 10 + (i % 15)),
        parentName: `Parent of ${studentNames[i]}`,
        parentContact: `+1-555-03${String(i + 10).padStart(2, "0")}`,
        status,
      },
    });
    students.push(student);
  }

  // 8. Attendance records for past 7 days including today
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - dayOffset);
    // Skip Sunday
    if (d.getUTCDay() === 0) continue;

    for (let sIdx = 0; sIdx < students.length; sIdx++) {
      const s = students[sIdx];
      let status: AttendanceStatus = AttendanceStatus.PRESENT;
      const mod = (sIdx + dayOffset) % 10;
      if (mod === 0) status = AttendanceStatus.ABSENT;
      else if (mod === 4) status = AttendanceStatus.LATE;

      await prisma.attendance.create({
        data: {
          studentId: s.id,
          classId: s.classId,
          date: d,
          status,
          remarks: status === AttendanceStatus.LATE ? "Arrived 10 mins late" : null,
          markedById: teachers[0].id,
        },
      });
    }
  }

  // 9. Examinations (2 completed + 2 upcoming)
  const pastExam1 = await prisma.examination.create({
    data: {
      name: "Midterm Assessment — Spring 2026",
      examType: "Midterm",
      classId: classes[0].id,
      academicYearId: currentYear.id,
      examDate: new Date(today.getTime() - 14 * 86400000),
      maxMarks: 100,
      passingMarks: 40,
      description: "Core midterm examination for CS Year 1",
    },
  });

  await prisma.examSubject.createMany({
    data: [
      { examinationId: pastExam1.id, subjectId: subjects[0].id, maxMarks: 100, passingMarks: 40 },
      { examinationId: pastExam1.id, subjectId: subjects[1].id, maxMarks: 100, passingMarks: 40 },
      { examinationId: pastExam1.id, subjectId: subjects[2].id, maxMarks: 100, passingMarks: 40 },
    ],
  });

  const csY1Students = students.filter((s) => s.classId === classes[0].id);
  const examSubIds = [subjects[0].id, subjects[1].id, subjects[2].id];

  for (let i = 0; i < csY1Students.length; i++) {
    for (let j = 0; j < examSubIds.length; j++) {
      const score = Math.min(98, 58 + ((i * 11 + j * 7) % 40));
      const { grade, isPassed } = calcGrade(score);
      await prisma.examResult.create({
        data: {
          examinationId: pastExam1.id,
          studentId: csY1Students[i].id,
          subjectId: examSubIds[j],
          marksObtained: score,
          maxMarks: 100,
          grade,
          isPassed,
        },
      });
    }
  }

  const upcomingExam1 = await prisma.examination.create({
    data: {
      name: "Final Semester Examination",
      examType: "Final",
      classId: classes[0].id,
      academicYearId: currentYear.id,
      examDate: new Date(today.getTime() + 18 * 86400000),
      maxMarks: 100,
      passingMarks: 40,
      description: "End of semester comprehensive exam",
    },
  });

  await prisma.examSubject.createMany({
    data: [
      { examinationId: upcomingExam1.id, subjectId: subjects[0].id, maxMarks: 100, passingMarks: 40 },
      { examinationId: upcomingExam1.id, subjectId: subjects[1].id, maxMarks: 100, passingMarks: 40 },
    ],
  });

  const upcomingExam2 = await prisma.examination.create({
    data: {
      name: "Quantitative Methods Quiz II",
      examType: "Quiz",
      classId: classes[2].id,
      academicYearId: currentYear.id,
      examDate: new Date(today.getTime() + 9 * 86400000),
      maxMarks: 50,
      passingMarks: 20,
      description: "Linear Algebra & Probability assessment",
    },
  });

  await prisma.examSubject.createMany({
    data: [
      { examinationId: upcomingExam2.id, subjectId: subjects[2].id, maxMarks: 50, passingMarks: 20 },
      { examinationId: upcomingExam2.id, subjectId: subjects[3].id, maxMarks: 50, passingMarks: 20 },
    ],
  });

  // 10. Fees & Payments
  const methods = [
    PaymentMethod.BANK_TRANSFER,
    PaymentMethod.CARD,
    PaymentMethod.UPI,
    PaymentMethod.CASH,
  ];

  for (let i = 0; i < students.length; i++) {
    const total = 2500;
    let paid = 0;
    let status: FeeStatus = FeeStatus.PENDING;

    if (i % 3 === 0) {
      paid = 2500;
      status = FeeStatus.PAID;
    } else if (i % 3 === 1) {
      paid = 1500;
      status = FeeStatus.PARTIALLY_PAID;
    }

    const fee = await prisma.fee.create({
      data: {
        studentId: students[i].id,
        academicYearId: currentYear.id,
        title: "Annual Tuition & Lab Fee 2026",
        totalAmount: total,
        paidAmount: paid,
        dueDate: new Date(today.getTime() + 30 * 86400000),
        status,
        description: "Standard academic year tuition and laboratory access",
      },
    });

    if (paid > 0) {
      await prisma.feePayment.create({
        data: {
          feeId: fee.id,
          amount: paid,
          paymentDate: new Date(today.getTime() - (i + 2) * 86400000),
          paymentMethod: methods[i % methods.length],
          transactionId: `TXN-2026-${String(1000 + i)}`,
          notes: status === FeeStatus.PAID ? "Full tuition settlement" : "First installment",
        },
      });
    }
  }

  // 11. Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        userId: adminUser.id,
        action: "SYSTEM_INITIALIZED",
        entityType: "System",
        description: "Academic Year 2026-2027 configured and activated",
      },
      {
        userId: adminUser.id,
        action: "STUDENT_ENROLLED",
        entityType: "Student",
        description: "20 students enrolled across 4 academic classes",
      },
      {
        userId: adminUser.id,
        action: "EXAM_SCHEDULED",
        entityType: "Examination",
        description: "Final Semester Examination scheduled for CS-Y1-A",
      },
      {
        userId: adminUser.id,
        action: "FEE_ASSIGNED",
        entityType: "Fee",
        description: "Annual Tuition & Lab Fee 2026 assigned to all active students",
      },
    ],
  });

  console.log("EduManage seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
