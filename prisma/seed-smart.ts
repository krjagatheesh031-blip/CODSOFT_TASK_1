import {
  PrismaClient,
  CourseLevel,
  ResourceType,
  SkillCategory,
  SkillProficiency,
  SkillVerificationStatus,
  AchievementCategory,
  VerificationStatus,
  CertificateCategory,
  DayOfWeek,
  InternshipApplicationStatus,
  FeedbackCategory,
  FeedbackStatus,
  SubmissionStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Smart EduManage expansion data...");

  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  const teachers = await prisma.teacher.findMany({ orderBy: { teacherId: "asc" } });
  const students = await prisma.student.findMany({ orderBy: { studentId: "asc" } });
  const classes = await prisma.class.findMany({ orderBy: { code: "asc" } });
  const subjects = await prisma.subject.findMany({ orderBy: { code: "asc" } });
  const departments = await prisma.department.findMany({ orderBy: { code: "asc" } });
  const currentYear = await prisma.academicYear.findFirst({ where: { isCurrent: true } });

  if (!admin || teachers.length === 0 || students.length === 0 || !currentYear) {
    throw new Error("Base seed data missing. Run `npm run db:seed` first.");
  }

  // 1. Standard Skills
  const techSkills = [
    "Java",
    "Python",
    "C/C++",
    "JavaScript",
    "React",
    "Next.js",
    "Node.js",
    "SQL",
    "Database Management",
    "Cloud Computing",
    "AI and Machine Learning",
  ];
  const profSkills = [
    "Communication",
    "Leadership",
    "Teamwork",
    "Problem Solving",
    "Time Management",
    "Presentation",
    "Critical Thinking",
  ];

  const skillRecords = [];
  for (const name of techSkills) {
    skillRecords.push(
      await prisma.skill.upsert({
        where: { name },
        update: {},
        create: { name, category: SkillCategory.TECHNICAL, isStandard: true },
      })
    );
  }
  for (const name of profSkills) {
    skillRecords.push(
      await prisma.skill.upsert({
        where: { name },
        update: {},
        create: { name, category: SkillCategory.PROFESSIONAL, isStandard: true },
      })
    );
  }

  // Assign skills to first 6 students
  for (let i = 0; i < Math.min(6, students.length); i++) {
    const s = students[i];
    const picks = [skillRecords[3], skillRecords[4], skillRecords[5], skillRecords[11], skillRecords[14]];
    for (let j = 0; j < picks.length; j++) {
      const sk = picks[j];
      const existing = await prisma.studentSkill.findUnique({
        where: { studentId_skillId: { studentId: s.id, skillId: sk.id } },
      });
      if (!existing) {
        await prisma.studentSkill.create({
          data: {
            studentId: s.id,
            skillId: sk.id,
            proficiency:
              j % 3 === 0
                ? SkillProficiency.ADVANCED
                : j % 2 === 0
                ? SkillProficiency.INTERMEDIATE
                : SkillProficiency.BEGINNER,
            experienceMonths: 6 + j * 4,
            status: j < 3 ? SkillVerificationStatus.VERIFIED : SkillVerificationStatus.PENDING,
          },
        });
      }
    }
  }

  // 2. LMS Courses, Modules, Lessons, Quizzes, Resources
  const existingCourses = await prisma.course.count();
  if (existingCourses === 0) {
    const course1 = await prisma.course.create({
      data: {
        code: "LMS-CS-101",
        title: "Full-Stack Next.js & TypeScript Engineering",
        description:
          "Build production-ready web applications with Next.js App Router, Prisma ORM, PostgreSQL, and Tailwind CSS.",
        category: "Web Development",
        durationHours: 24,
        level: CourseLevel.INTERMEDIATE,
        instructorId: teachers[0].id,
        departmentId: departments[0]?.id,
        isApproved: true,
        isPublished: true,
        modules: {
          create: [
            {
              title: "Module 1: Modern React & Next.js App Router",
              description: "Server Components, routing, and layouts",
              orderIndex: 1,
              lessons: {
                create: [
                  {
                    title: "App Router Architecture & Server Components",
                    content: "Learn how React Server Components reduce bundle size and simplify data fetching.",
                    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
                    durationMins: 18,
                    orderIndex: 1,
                  },
                  {
                    title: "RESTful Route Handlers & Zod Validation",
                    content: "Validating API payloads cleanly on the server.",
                    durationMins: 22,
                    orderIndex: 2,
                  },
                ],
              },
            },
            {
              title: "Module 2: PostgreSQL & Prisma ORM",
              description: "Relational modeling, migrations, and transactions",
              orderIndex: 2,
              lessons: {
                create: [
                  {
                    title: "Schema Design & Foreign Key Integrity",
                    content: "Designing scalable relational schemas with Prisma.",
                    durationMins: 25,
                    orderIndex: 1,
                  },
                ],
              },
            },
          ],
        },
        resources: {
          create: [
            {
              title: "Next.js App Router Architecture Cheatsheet (PDF)",
              description: "Quick reference for Server & Client boundaries",
              resourceType: ResourceType.LINK,
              fileUrl: "https://nextjs.org/docs",
              fileName: "nextjs-architecture.pdf",
              uploadedById: teachers[0].id,
            },
          ],
        },
        quizzes: {
          create: [
            {
              title: "Module 1 Readiness Check",
              description: "Verify your understanding of Next.js & TypeScript fundamentals",
              timeLimitMins: 10,
              passingPct: 60,
              questions: {
                create: [
                  {
                    question: "Where do Next.js Route Handlers execute?",
                    options: ["Browser only", "Server / Node.js runtime", "CSS engine", "Database trigger"],
                    correctIndex: 1,
                    orderIndex: 1,
                  },
                  {
                    question: "Which library is used in EduManage for runtime schema validation?",
                    options: ["Zod", "jQuery", "Moment.js", "Lodash"],
                    correctIndex: 0,
                    orderIndex: 2,
                  },
                ],
              },
            },
          ],
        },
      },
      include: { modules: { include: { lessons: true } } },
    });

    const course2 = await prisma.course.create({
      data: {
        code: "LMS-AI-201",
        title: "Applied Machine Learning & Data Science",
        description:
          "Hands-on introduction to supervised learning, feature engineering, and model evaluation with Python.",
        category: "Artificial Intelligence",
        durationHours: 30,
        level: CourseLevel.ADVANCED,
        instructorId: teachers[1]?.id || teachers[0].id,
        departmentId: departments[1]?.id || departments[0]?.id,
        isApproved: true,
        isPublished: true,
        modules: {
          create: [
            {
              title: "Module 1: Linear Models & Gradient Descent",
              orderIndex: 1,
              lessons: {
                create: [
                  {
                    title: "Cost Functions & Optimization",
                    content: "Understanding MSE, cross-entropy, and gradient updates.",
                    durationMins: 20,
                    orderIndex: 1,
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // Enroll first 5 students in course1 and course2
    const c1LessonIds = course1.modules.flatMap((m) => m.lessons.map((l) => l.id));
    for (let i = 0; i < Math.min(5, students.length); i++) {
      await prisma.courseEnrollment.create({
        data: {
          courseId: course1.id,
          studentId: students[i].id,
          progressPct: i === 0 ? 67 : 33,
          completedLessonIds: i === 0 ? c1LessonIds.slice(0, 2) : c1LessonIds.slice(0, 1),
        },
      });
      await prisma.courseEnrollment.create({
        data: {
          courseId: course2.id,
          studentId: students[i].id,
          progressPct: 0,
        },
      });
    }

    // Assignments
    const assign1 = await prisma.assignment.create({
      data: {
        title: "Build a RESTful Student API with Zod",
        description: "Implement GET, POST, and PATCH endpoints with server-side validation and proper HTTP status codes.",
        courseId: course1.id,
        classId: classes[0]?.id,
        teacherId: teachers[0].id,
        dueDate: new Date(Date.now() + 5 * 86400000),
        maxMarks: 100,
      },
    });

    const assign2 = await prisma.assignment.create({
      data: {
        title: "Database Normalization Case Study",
        description: "Normalize an institutional fee ledger to 3NF and document foreign key constraints.",
        courseId: course1.id,
        classId: classes[0]?.id,
        teacherId: teachers[0].id,
        dueDate: new Date(Date.now() - 2 * 86400000),
        maxMarks: 50,
      },
    });

    if (students[0]) {
      await prisma.assignmentSubmission.create({
        data: {
          assignmentId: assign2.id,
          studentId: students[0].id,
          content: "Submitted 3NF ER diagram and SQL migration script.",
          status: SubmissionStatus.GRADED,
          marksObtained: 46,
          feedback: "Excellent normalization and clear constraint documentation.",
          gradedAt: new Date(),
        },
      });
    }
  }

  // 3. Weekly Timetables (conflict-free)
  const existingTT = await prisma.timetable.count();
  if (existingTT === 0 && classes.length > 0 && subjects.length >= 3) {
    const days: DayOfWeek[] = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
    ];
    for (let cIdx = 0; cIdx < classes.length; cIdx++) {
      const cls = classes[cIdx];
      const tt = await prisma.timetable.create({
        data: {
          name: `${cls.code} Weekly Schedule`,
          academicYearId: currentYear.id,
          classId: cls.id,
          isPublished: true,
        },
      });
      for (let dIdx = 0; dIdx < days.length; dIdx++) {
        const sub = subjects[(cIdx + dIdx) % subjects.length];
        const tch = teachers[(cIdx + dIdx) % teachers.length];
        const hour = 9 + ((cIdx + dIdx) % 4); // distinct rooms & times
        await prisma.timetableEntry.create({
          data: {
            timetableId: tt.id,
            classId: cls.id,
            subjectId: sub.id,
            teacherId: tch.id,
            dayOfWeek: days[dIdx],
            startTime: `${String(hour).padStart(2, "0")}:00`,
            endTime: `${String(hour + 1).padStart(2, "0")}:00`,
            classroom: `Room-${101 + cIdx}`,
          },
        });
      }
    }
  }

  // 4. Achievements & Certificates
  const existingAch = await prisma.achievement.count();
  if (existingAch === 0 && students.length >= 3) {
    await prisma.achievement.createMany({
      data: [
        {
          studentId: students[0].id,
          title: "1st Place — National Smart Campus Hackathon",
          description: "Built an AI-powered campus energy optimizer in 36 hours.",
          category: AchievementCategory.HACKATHON_WINNER,
          achievementDate: new Date(Date.now() - 20 * 86400000),
          organization: "TechInnovate India",
          status: VerificationStatus.APPROVED,
          reviewedById: admin.id,
          reviewComment: "Verified with hackathon organizers.",
          reviewedAt: new Date(),
        },
        {
          studentId: students[0].id,
          title: "IEEE Student Research Symposium Presenter",
          description: "Presented paper on distributed edge caching.",
          category: AchievementCategory.RESEARCH_PUBLICATIONS,
          achievementDate: new Date(Date.now() - 5 * 86400000),
          organization: "IEEE Student Branch",
          status: VerificationStatus.PENDING,
        },
        {
          studentId: students[1].id,
          title: "Dean's Merit List — Spring Semester",
          description: "Achieved top 5% academic standing.",
          category: AchievementCategory.ACADEMIC_EXCELLENCE,
          achievementDate: new Date(Date.now() - 15 * 86400000),
          organization: "EduManage Academic Council",
          status: VerificationStatus.APPROVED,
          reviewedById: admin.id,
          reviewedAt: new Date(),
        },
      ],
    });
  }

  const existingCert = await prisma.certificate.count();
  if (existingCert === 0 && students.length >= 2) {
    const cert1 = await prisma.certificate.create({
      data: {
        studentId: students[0].id,
        title: "Full-Stack Web Engineering Excellence",
        category: CertificateCategory.COURSE_COMPLETION,
        issuingOrg: "EduManage Institute",
        issueDate: new Date(Date.now() - 10 * 86400000),
        verificationId: "EDU-CERT-2026-0001",
        isInstitutionIssued: true,
        status: VerificationStatus.APPROVED,
        reviewedById: admin.id,
      },
    });
    await prisma.certificateVerification.create({
      data: {
        certificateId: cert1.id,
        verificationCode: "EDU-CERT-2026-0001",
        verifiedById: admin.id,
      },
    });

    await prisma.certificate.create({
      data: {
        studentId: students[0].id,
        title: "AWS Certified Cloud Practitioner",
        category: CertificateCategory.TECHNICAL_CERTIFICATION,
        issuingOrg: "Amazon Web Services",
        issueDate: new Date(Date.now() - 3 * 86400000),
        isInstitutionIssued: false,
        status: VerificationStatus.PENDING,
      },
    });
  }

  // 5. Internships & Applications
  const existingInternships = await prisma.internship.count();
  if (existingInternships === 0) {
    const int1 = await prisma.internship.create({
      data: {
        title: "Full-Stack Software Engineering Intern",
        companyName: "NovaCloud Systems",
        companyWebsite: "https://novacloud.example.com",
        location: "Bengaluru / Hybrid",
        isRemote: false,
        stipend: "$800 / month",
        duration: "6 Months",
        description: "Work with Next.js, TypeScript, and PostgreSQL on enterprise SaaS workflows.",
        requiredSkills: ["TypeScript", "React", "Next.js", "SQL"],
        eligibility: "B.Sc. / B.Tech. CS & Data Science students with >= 75% attendance",
        deadline: new Date(Date.now() + 25 * 86400000),
        isActive: true,
      },
    });
    await prisma.internship.create({
      data: {
        title: "Machine Learning Research Intern",
        companyName: "VectorAI Labs",
        location: "Remote",
        isRemote: true,
        stipend: "$1,000 / month",
        duration: "3 Months",
        description: "Assist in model evaluation, RAG pipelines, and benchmark curation.",
        requiredSkills: ["Python", "AI and Machine Learning", "SQL"],
        eligibility: "Open to all departments with strong Python fundamentals",
        deadline: new Date(Date.now() + 15 * 86400000),
        isActive: true,
      },
    });

    if (students[0]) {
      await prisma.internshipApplication.create({
        data: {
          internshipId: int1.id,
          studentId: students[0].id,
          coverNote: "Passionate about full-stack TypeScript and PostgreSQL systems.",
          status: InternshipApplicationStatus.SHORTLISTED,
        },
      });
    }
  }

  // 6. Feedback, Announcements & Notifications
  const existingAnn = await prisma.announcement.count();
  if (existingAnn === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "Spring 2026 Smart LMS & Career Portal Launch",
          description:
            "Students can now enroll in self-paced LMS courses, verify skills, and apply for summer internships directly from EduManage.",
          category: "Academic",
          targetRole: "ALL",
          createdById: admin.id,
        },
        {
          title: "Hackathon Evidence Submission Deadline",
          description: "Submit all external competition certificates before the end of the month for institutional verification.",
          category: "Events",
          targetRole: "STUDENT",
          createdById: admin.id,
        },
      ],
    });
  }

  const existingFb = await prisma.feedback.count();
  if (existingFb === 0 && students[0]) {
    await prisma.feedback.create({
      data: {
        studentId: students[0].id,
        category: FeedbackCategory.COURSE,
        targetName: "Full-Stack Next.js & TypeScript Engineering",
        rating: 5,
        comments: "The hands-on Prisma and API modules are very practical and well-structured.",
        isAnonymous: false,
        status: FeedbackStatus.REVIEWED,
      },
    });
  }

  const existingNotifs = await prisma.notification.count();
  if (existingNotifs === 0) {
    const users = await prisma.user.findMany({ take: 5 });
    for (const u of users) {
      await prisma.notification.create({
        data: {
          userId: u.id,
          title: "Welcome to Smart EduManage 2.0",
          message: "Explore the new LMS, Timetable, Skills, Certificates, and Internship portals.",
          category: "ANNOUNCEMENT",
          link: u.role === "ADMIN" ? "/admin" : u.role === "TEACHER" ? "/teacher" : "/student",
        },
      });
    }
  }

  console.log("Smart EduManage seed completed.");
}

main()
  .catch((e) => {
    console.error("Smart seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
