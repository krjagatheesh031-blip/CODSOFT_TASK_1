import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const studentCreateSchema = z.object({
  studentId: z.string().min(2, "Student ID is required").max(30),
  fullName: z.string().min(2, "Full name is required").max(100),
  profilePhoto: z.string().optional().nullable(),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(5, "Phone number is required").max(30),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  address: z.string().min(3, "Address is required").max(250),
  classId: z.string().min(1, "Class is required"),
  departmentId: z.string().min(1, "Department is required"),
  admissionDate: z.string().optional(),
  parentName: z.string().min(2, "Parent/Guardian name is required"),
  parentContact: z.string().min(5, "Parent/Guardian contact is required"),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
  password: z.string().min(6).optional(),
});

export const studentUpdateSchema = studentCreateSchema.partial().omit({ password: true });

export const teacherCreateSchema = z.object({
  teacherId: z.string().min(2, "Teacher ID is required").max(30),
  fullName: z.string().min(2, "Full name is required").max(100),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(5, "Phone number is required").max(30),
  qualification: z.string().min(2, "Qualification is required"),
  subjectSpecialty: z.string().min(2, "Subject specialty is required"),
  departmentId: z.string().min(1, "Department is required"),
  joiningDate: z.string().optional(),
  status: z.enum(["ACTIVE", "ON_LEAVE", "INACTIVE"]).default("ACTIVE"),
  password: z.string().min(6).optional(),
});

export const teacherUpdateSchema = teacherCreateSchema.partial().omit({ password: true });

export const departmentSchema = z.object({
  code: z.string().min(2, "Code is required").max(15),
  name: z.string().min(2, "Department name is required").max(100),
  description: z.string().optional().nullable(),
  headName: z.string().optional().nullable(),
});

export const classSchema = z.object({
  code: z.string().min(2, "Class code is required").max(30),
  name: z.string().min(2, "Class name is required").max(100),
  section: z.string().min(1).max(10).default("A"),
  academicYearId: z.string().min(1, "Academic year is required"),
  departmentId: z.string().min(1, "Department is required"),
  classTeacherId: z.string().optional().nullable(),
  capacity: z.coerce.number().int().min(1).max(500).default(40),
  subjectIds: z.array(z.string()).optional(),
});

export const subjectSchema = z.object({
  code: z.string().min(2, "Subject code is required").max(20),
  name: z.string().min(2, "Subject name is required").max(100),
  credits: z.coerce.number().int().min(1).max(20).default(3),
  departmentId: z.string().min(1, "Department is required"),
  teacherId: z.string().optional().nullable(),
});

export const attendanceBulkSchema = z.object({
  classId: z.string().min(1, "Class is required"),
  date: z.string().min(1, "Date is required"),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(["PRESENT", "ABSENT", "LATE"]),
        remarks: z.string().optional().nullable(),
      })
    )
    .min(1, "At least one attendance record is required"),
});

export const examinationSchema = z.object({
  name: z.string().min(2, "Examination name is required").max(120),
  examType: z.string().min(2).default("Midterm"),
  classId: z.string().min(1, "Class is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
  examDate: z.string().min(1, "Exam date is required"),
  maxMarks: z.coerce.number().int().min(1).max(1000).default(100),
  passingMarks: z.coerce.number().int().min(1).max(1000).default(40),
  description: z.string().optional().nullable(),
  subjectIds: z.array(z.string()).min(1, "Select at least one subject"),
});

export const examResultsBulkSchema = z.object({
  examinationId: z.string().min(1),
  subjectId: z.string().min(1),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.coerce.number().min(0),
        remarks: z.string().optional().nullable(),
      })
    )
    .min(1),
});

export const feeSchema = z.object({
  studentId: z.string().min(1, "Student is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
  title: z.string().min(2, "Fee title is required"),
  totalAmount: z.coerce.number().positive("Total amount must be positive"),
  dueDate: z.string().min(1, "Due date is required"),
  description: z.string().optional().nullable(),
});

export const feePaymentSchema = z.object({
  feeId: z.string().min(1, "Fee record is required"),
  amount: z.coerce.number().positive("Payment amount must be positive"),
  paymentDate: z.string().optional(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "CARD", "UPI", "CHEQUE"]),
  transactionId: z.string().min(3, "Transaction/Reference ID is required"),
  notes: z.string().optional().nullable(),
});
