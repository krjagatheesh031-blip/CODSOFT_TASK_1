"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Download,
  Eye,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { exportToCsv, formatDate } from "@/lib/utils";

interface StudentRow {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  admissionDate: string;
  status: "ACTIVE" | "INACTIVE";
  class: { id: string; code: string; name: string };
  department: { id: string; code: string; name: string };
}

interface ClassOption {
  id: string;
  code: string;
  name: string;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<StudentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        sortBy,
        sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      if (classId) params.set("classId", classId);
      if (status) params.set("status", status);

      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStudents(data.students);
        setTotalPages(data.pagination.totalPages || 1);
        setTotal(data.pagination.total || 0);
      } else {
        toast.error(data.error || "Failed to load students");
      }
    } catch {
      toast.error("Error loading students");
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, classId, status]);

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => setClasses(d.classes || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 200);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/students/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Failed to delete student");
        return;
      }
      toast.success(`Deleted ${deleteTarget.fullName}`);
      setDeleteTarget(null);
      fetchStudents();
    } catch {
      toast.error("Error deleting student");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch(`/api/students?limit=100`);
      const data = await res.json();
      const rows = (data.students as StudentRow[]).map((s) => [
        s.studentId,
        s.fullName,
        s.email,
        s.phone,
        s.class.code,
        s.department.name,
        s.status,
        formatDate(s.admissionDate),
      ]);
      exportToCsv(
        "edumanage-students.csv",
        ["Student ID", "Full Name", "Email", "Phone", "Class", "Department", "Status", "Admission Date"],
        rows
      );
      toast.success("Students exported to CSV");
    } catch {
      toast.error("Failed to export CSV");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Student Management
          </h1>
          <p className="text-sm text-slate-500">
            Manage enrolled students, academic classes, and guardian records ({total} total)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/students/new">
              <Plus className="h-4 w-4" />
              Add Student
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-indigo-600" />
              Student Directory
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search name, ID, or email..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
              <Select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-44"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </Select>
              <Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-36"
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("studentId")}
                    className="inline-flex items-center gap-1 hover:text-slate-800"
                  >
                    Student ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort("fullName")}
                    className="inline-flex items-center gap-1 hover:text-slate-800"
                  >
                    Full Name <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-400">
                    Loading students...
                  </TableCell>
                </TableRow>
              ) : students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-slate-400">
                    No students match your current filters.
                  </TableCell>
                </TableRow>
              ) : (
                students.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs font-semibold text-indigo-700">
                      {s.studentId}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{s.fullName}</p>
                        <p className="text-xs text-slate-400">{s.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{s.class.code}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {s.department.name}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{s.phone}</TableCell>
                    <TableCell>
                      <Badge variant={s.status === "ACTIVE" ? "success" : "destructive"}>
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button asChild variant="ghost" size="icon" title="View & Edit">
                          <Link href={`/admin/students/${s.id}`}>
                            <Eye className="h-4 w-4 text-slate-600" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete Student"
                          onClick={() => setDeleteTarget(s)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Student Record"
        description={`Are you sure you want to permanently delete ${deleteTarget?.fullName} (${deleteTarget?.studentId})? This will remove their user account, attendance, and fee records.`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
