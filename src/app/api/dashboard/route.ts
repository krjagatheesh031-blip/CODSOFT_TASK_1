import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (session.role === "ADMIN") {
      const [
        totalStudents,
        totalTeachers,
        totalDepartments,
        totalClasses,
        activeCourses,
        totalEnrollments,
        todayAttendance,
        fees,
        upcomingExams,
        recentStudents,
        recentActivities,
        departments,
        last7DaysAttendance,
        totalCertificates,
        pendingAchievements,
        pendingCertificates,
        activeInternships,
        skillCounts,
      ] = await Promise.all([
        prisma.student.count({ where: { status: "ACTIVE" } }),
        prisma.teacher.count({ where: { status: "ACTIVE" } }),
        prisma.department.count(),
        prisma.class.count(),
        prisma.course.count({ where: { isPublished: true, isApproved: true } }),
        prisma.courseEnrollment.count(),
        prisma.attendance.findMany({ where: { date: today } }),
        prisma.fee.findMany({ select: { totalAmount: true, paidAmount: true, status: true } }),
        prisma.examination.findMany({
          where: { examDate: { gte: today } },
          include: {
            class: { select: { name: true, code: true } },
            subjects: { include: { subject: { select: { name: true } } } },
          },
          orderBy: { examDate: "asc" },
          take: 5,
        }),
        prisma.student.findMany({
          include: {
            class: { select: { name: true, code: true } },
            department: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        prisma.activityLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { user: { select: { name: true, role: true } } },
        }),
        prisma.department.findMany({
          include: { _count: { select: { students: true, teachers: true } } },
        }),
        prisma.attendance.findMany({
          where: {
            date: {
              gte: new Date(today.getTime() - 6 * 86400000),
              lte: today,
            },
          },
          orderBy: { date: "asc" },
        }),
        prisma.certificate.count({ where: { status: "APPROVED" } }),
        prisma.achievement.count({ where: { status: "PENDING" } }),
        prisma.certificate.count({ where: { status: "PENDING" } }),
        prisma.internship.count({ where: { isActive: true } }),
        prisma.studentSkill.groupBy({
          by: ["proficiency"],
          _count: { id: true },
        }),
      ]);

      const todayPresent = todayAttendance.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      const todayTotal = todayAttendance.length;
      const todayAttendanceRate =
        todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0;

      const pendingFees = fees.filter((f) => f.status !== "PAID");
      const pendingFeesAmount = pendingFees.reduce(
        (acc, f) => acc + Math.max(0, f.totalAmount - f.paidAmount),
        0
      );
      const totalCollected = fees.reduce((acc, f) => acc + f.paidAmount, 0);
      const totalExpected = fees.reduce((acc, f) => acc + f.totalAmount, 0);

      const attMap = new Map<
        string,
        { date: string; present: number; absent: number; late: number }
      >();
      for (const rec of last7DaysAttendance) {
        const key = rec.date.toISOString().slice(0, 10);
        if (!attMap.has(key)) {
          attMap.set(key, {
            date: new Date(key).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            }),
            present: 0,
            absent: 0,
            late: 0,
          });
        }
        const entry = attMap.get(key)!;
        if (rec.status === "PRESENT") entry.present++;
        else if (rec.status === "ABSENT") entry.absent++;
        else entry.late++;
      }

      return NextResponse.json({
        role: "ADMIN",
        summary: {
          totalStudents,
          totalTeachers,
          totalDepartments,
          totalClasses,
          activeCourses,
          totalEnrollments,
          todayAttendanceRate,
          todayPresent,
          todayTotal,
          pendingFeesCount: pendingFees.length,
          pendingFeesAmount,
          upcomingExamsCount: upcomingExams.length,
          totalCertificates,
          pendingVerifications: pendingAchievements + pendingCertificates,
          activeInternships,
        },
        enrollmentChart: departments.map((d) => ({
          name: d.code,
          fullName: d.name,
          students: d._count.students,
          teachers: d._count.teachers,
        })),
        attendanceChart: Array.from(attMap.values()),
        skillDistribution: skillCounts.map((s) => ({
          level: s.proficiency,
          count: s._count.id,
        })),
        feeSummary: {
          totalExpected,
          totalCollected,
          pendingAmount: pendingFeesAmount,
          paidCount: fees.filter((f) => f.status === "PAID").length,
          partialCount: fees.filter((f) => f.status === "PARTIALLY_PAID").length,
          pendingCount: fees.filter((f) => f.status === "PENDING").length,
        },
        recentStudents,
        upcomingExams,
        recentActivities,
      });
    }

    if (session.role === "TEACHER") {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: session.userId },
        include: {
          department: true,
          classes: { include: { _count: { select: { students: true } } } },
          classAssignments: {
            include: {
              class: { include: { _count: { select: { students: true } } } },
              subject: true,
            },
          },
        },
      });

      if (!teacher) {
        return NextResponse.json({ error: "Teacher profile not found" }, { status: 404 });
      }

      const assignedClassIds = Array.from(
        new Set([
          ...teacher.classes.map((c) => c.id),
          ...teacher.classAssignments.map((ca) => ca.classId),
        ])
      );

      const [
        studentCount,
        todayAttendance,
        upcomingExams,
        pendingSubmissions,
        pendingAchievements,
        pendingSkills,
        timetableToday,
        recentFeedback,
      ] = await Promise.all([
        prisma.student.count({
          where: { classId: { in: assignedClassIds }, status: "ACTIVE" },
        }),
        prisma.attendance.findMany({
          where: { classId: { in: assignedClassIds }, date: today },
        }),
        prisma.examination.findMany({
          where: { classId: { in: assignedClassIds }, examDate: { gte: today } },
          include: { class: { select: { name: true, code: true } } },
          orderBy: { examDate: "asc" },
          take: 5,
        }),
        prisma.assignmentSubmission.count({
          where: {
            assignment: { teacherId: teacher.id },
            status: { in: ["SUBMITTED", "LATE"] },
          },
        }),
        prisma.achievement.findMany({
          where: { status: "PENDING" },
          include: { student: { select: { fullName: true, studentId: true } } },
          take: 5,
        }),
        prisma.studentSkill.count({ where: { status: "PENDING" } }),
        prisma.timetableEntry.findMany({
          where: { teacherId: teacher.id },
          include: {
            class: { select: { code: true } },
            subject: { select: { code: true, name: true } },
          },
          orderBy: { startTime: "asc" },
          take: 5,
        }),
        prisma.feedback.findMany({
          where: { category: "TEACHER" },
          orderBy: { createdAt: "desc" },
          take: 4,
        }),
      ]);

      const todayPresent = todayAttendance.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;

      return NextResponse.json({
        role: "TEACHER",
        teacher,
        summary: {
          assignedClasses: assignedClassIds.length,
          assignedStudents: studentCount,
          todayMarked: todayAttendance.length,
          todayPresent,
          upcomingExamsCount: upcomingExams.length,
          pendingEvaluations: pendingSubmissions,
          pendingSkills,
          pendingAchievementsCount: pendingAchievements.length,
        },
        upcomingExams,
        pendingAchievements,
        timetableToday,
        recentFeedback: recentFeedback.map((f) => ({
          id: f.id,
          rating: f.rating,
          comments: f.comments,
          createdAt: f.createdAt,
        })),
      });
    }

    // STUDENT
    const student = await prisma.student.findUnique({
      where: { userId: session.userId },
      include: {
        class: { include: { classTeacher: { select: { fullName: true } } } },
        department: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    const [
      attendances,
      results,
      fees,
      upcomingExams,
      enrollments,
      assignments,
      achievements,
      certificates,
      skills,
      timetableEntries,
      internships,
      announcements,
      recommendedCourses,
    ] = await Promise.all([
      prisma.attendance.findMany({
        where: { studentId: student.id },
        orderBy: { date: "desc" },
      }),
      prisma.examResult.findMany({
        where: { studentId: student.id },
        include: {
          examination: { select: { name: true, examDate: true } },
          subject: { select: { name: true, code: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.fee.findMany({
        where: { studentId: student.id },
        include: { payments: { orderBy: { paymentDate: "desc" } } },
      }),
      prisma.examination.findMany({
        where: { classId: student.classId, examDate: { gte: today } },
        orderBy: { examDate: "asc" },
        take: 5,
      }),
      prisma.courseEnrollment.findMany({
        where: { studentId: student.id },
        include: {
          course: {
            select: {
              id: true,
              code: true,
              title: true,
              category: true,
              level: true,
              instructor: { select: { fullName: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.assignment.findMany({
        where: { classId: student.classId },
        include: {
          submissions: { where: { studentId: student.id } },
        },
      }),
      prisma.achievement.findMany({
        where: { studentId: student.id },
        orderBy: { achievementDate: "desc" },
        take: 4,
      }),
      prisma.certificate.findMany({
        where: { studentId: student.id },
        orderBy: { issueDate: "desc" },
        take: 4,
      }),
      prisma.studentSkill.findMany({
        where: { studentId: student.id },
        include: { skill: { select: { name: true, category: true } } },
        take: 8,
      }),
      prisma.timetableEntry.findMany({
        where: { classId: student.classId },
        include: {
          subject: { select: { code: true, name: true } },
          teacher: { select: { fullName: true } },
        },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        take: 6,
      }),
      prisma.internship.findMany({
        where: { isActive: true },
        orderBy: { deadline: "asc" },
        take: 3,
      }),
      prisma.announcement.findMany({
        where: { OR: [{ targetRole: "ALL" }, { targetRole: "STUDENT" }] },
        orderBy: { publishedAt: "desc" },
        take: 4,
      }),
      prisma.course.findMany({
        where: {
          isApproved: true,
          isPublished: true,
          enrollments: { none: { studentId: student.id } },
        },
        include: {
          instructor: { select: { fullName: true } },
          _count: { select: { modules: true } },
        },
        take: 4,
      }),
    ]);

    const totalDays = attendances.length;
    const presentDays = attendances.filter((a) => a.status === "PRESENT").length;
    const lateDays = attendances.filter((a) => a.status === "LATE").length;
    const absentDays = attendances.filter((a) => a.status === "ABSENT").length;
    const attendancePct =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    const totalFee = fees.reduce((acc, f) => acc + f.totalAmount, 0);
    const paidFee = fees.reduce((acc, f) => acc + f.paidAmount, 0);
    const pendingFee = Math.max(0, totalFee - paidFee);

    const submittedCount = assignments.filter((a) => a.submissions.length > 0).length;
    const pendingAssignments = assignments.length - submittedCount;
    const assignmentCompletionPct =
      assignments.length > 0 ? Math.round((submittedCount / assignments.length) * 100) : 100;

    return NextResponse.json({
      role: "STUDENT",
      student,
      summary: {
        attendancePct,
        totalDays,
        presentDays,
        absentDays,
        lateDays,
        totalFee,
        paidFee,
        pendingFee,
        resultsCount: results.length,
        upcomingExamsCount: upcomingExams.length,
        coursesEnrolled: enrollments.length,
        assignmentCompletionPct,
        pendingAssignments,
        totalAchievements: achievements.length,
        certificatesEarned: certificates.filter((c) => c.status === "APPROVED").length,
        skillsAcquired: skills.length,
        upcomingClasses: timetableEntries.length,
      },
      recentResults: results.slice(0, 5),
      upcomingExams,
      enrollments,
      achievements,
      certificates,
      studentSkills: skills,
      timetableEntries,
      internships,
      announcements,
      recommendedCourses,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json({ error: "Failed to load dashboard data" }, { status: 500 });
  }
}
