"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { studentCreateSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type StudentFormValues = z.infer<typeof studentCreateSchema>;

interface Option {
  id: string;
  code: string;
  name: string;
}

export default function AddStudentPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<Option[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentCreateSchema),
    defaultValues: {
      gender: "MALE",
      status: "ACTIVE",
      admissionDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    Promise.all([fetch("/api/classes"), fetch("/api/departments")])
      .then(async ([cRes, dRes]) => {
        const cData = await cRes.json();
        const dData = await dRes.json();
        setClasses(cData.classes || []);
        setDepartments(dData.departments || []);
      })
      .catch(() => toast.error("Failed to load classes and departments"));
  }, []);

  const onSubmit = async (values: StudentFormValues) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add student");
        return;
      }
      toast.success(`Student ${data.student.fullName} added successfully`);
      router.push("/admin/students");
    } catch {
      toast.error("Failed to create student");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon">
          <Link href="/admin/students">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Add New Student</h1>
          <p className="text-sm text-slate-500">
            Register a student and create their institutional login account
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Information</CardTitle>
          <CardDescription>
            Default student password is <code className="text-indigo-600">Student@123</code> unless specified below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="studentId">Student ID *</Label>
              <Input id="studentId" placeholder="STU-2026-021" {...register("studentId")} />
              {errors.studentId && <p className="text-xs text-red-600">{errors.studentId.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input id="fullName" placeholder="Alex Mercer" {...register("fullName")} />
              {errors.fullName && <p className="text-xs text-red-600">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address *</Label>
              <Input id="email" type="email" placeholder="alex.mercer@edumanage.edu" {...register("email")} />
              {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input id="phone" placeholder="+1-555-0299" {...register("phone")} />
              {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dateOfBirth">Date of Birth *</Label>
              <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
              {errors.dateOfBirth && <p className="text-xs text-red-600">{errors.dateOfBirth.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gender">Gender *</Label>
              <Select id="gender" {...register("gender")}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="departmentId">Department *</Label>
              <Select id="departmentId" {...register("departmentId")}>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </Select>
              {errors.departmentId && <p className="text-xs text-red-600">{errors.departmentId.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="classId">Class *</Label>
              <Select id="classId" {...register("classId")}>
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
              {errors.classId && <p className="text-xs text-red-600">{errors.classId.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admissionDate">Admission Date</Label>
              <Input id="admissionDate" type="date" {...register("admissionDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status *</Label>
              <Select id="status" {...register("status")}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="address">Address *</Label>
              <Input id="address" placeholder="123 Campus Way, Academic District" {...register("address")} />
              {errors.address && <p className="text-xs text-red-600">{errors.address.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="parentName">Parent / Guardian Name *</Label>
              <Input id="parentName" placeholder="Robert Mercer" {...register("parentName")} />
              {errors.parentName && <p className="text-xs text-red-600">{errors.parentName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="parentContact">Parent / Guardian Contact *</Label>
              <Input id="parentContact" placeholder="+1-555-0399" {...register("parentContact")} />
              {errors.parentContact && <p className="text-xs text-red-600">{errors.parentContact.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profilePhoto">Profile Photo URL (Optional)</Label>
              <Input id="profilePhoto" placeholder="https://..." {...register("profilePhoto")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Initial Password (Optional)</Label>
              <Input id="password" type="password" placeholder="Defaults to Student@123" {...register("password")} />
            </div>

            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button asChild variant="outline">
                <Link href="/admin/students">Cancel</Link>
              </Button>
              <Button type="submit" disabled={submitting}>
                <Save className="h-4 w-4" />
                {submitting ? "Saving..." : "Save Student"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
