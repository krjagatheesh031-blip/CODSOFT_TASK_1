"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, Check, X, Plus, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface CertRow {
  id: string;
  title: string;
  category: string;
  issuingOrg: string;
  issueDate: string;
  fileUrl: string | null;
  verificationId: string | null;
  isInstitutionIssued: boolean;
  status: string;
  student: { id: string; studentId: string; fullName: string };
}

export function CertificateManager({ canIssue = false }: { canIssue?: boolean }) {
  const [certs, setCerts] = useState<CertRow[]>([]);
  const [students, setStudents] = useState<{ id: string; studentId: string; fullName: string }[]>([]);
  const [issueOpen, setIssueOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    title: "",
    category: "ACADEMIC_ACHIEVEMENT",
    issuingOrg: "EduManage Institute",
    issueDate: new Date().toISOString().slice(0, 10),
  });

  const load = async () => {
    const res = await fetch("/api/certificates");
    if (res.ok) setCerts((await res.json()).certificates || []);
    if (canIssue) {
      const sRes = await fetch("/api/students?limit=100");
      if (sRes.ok) {
        const list = (await sRes.json()).students || [];
        setStudents(list);
        if (list[0]) setForm((p) => ({ ...p, studentId: list[0].id }));
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canIssue]);

  const review = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/certificates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Certificate ${status.toLowerCase()}`);
      load();
    }
  };

  const issueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Institutional certificate issued with verification ID");
      setIssueOpen(false);
      load();
    } else {
      toast.error("Failed to issue certificate");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Certificate Verification & Issuance
          </h1>
          <p className="text-sm text-slate-500">
            Verify student-uploaded certificates and issue official institution credentials
          </p>
        </div>
        {canIssue && (
          <Button size="sm" onClick={() => setIssueOpen(true)}>
            <Plus className="h-4 w-4" /> Issue Institutional Certificate
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {certs.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BadgeCheck className="h-4 w-4 text-teal-600" />
                    {c.title}
                  </CardTitle>
                  <CardDescription>
                    {c.student.fullName} ({c.student.studentId}) · {c.issuingOrg} ·{" "}
                    {formatDate(c.issueDate)}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    c.status === "APPROVED"
                      ? "success"
                      : c.status === "REJECTED"
                      ? "destructive"
                      : "warning"
                  }
                >
                  {c.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {c.verificationId && (
                <div className="flex items-center gap-1.5 rounded bg-teal-50 px-2.5 py-1.5 font-mono text-teal-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> {c.verificationId}
                </div>
              )}
              {c.fileUrl && (
                <a
                  href={c.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                >
                  View Uploaded File <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {c.status === "PENDING" && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={() => review(c.id, "APPROVED")}>
                    <Check className="h-3.5 w-3.5" /> Verify & Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => review(c.id, "REJECTED")}>
                    <X className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Issue Institutional Certificate</DialogTitle>
          </DialogHeader>
          <form onSubmit={issueCert} className="space-y-3">
            <div className="space-y-1">
              <Label>Student *</Label>
              <Select
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentId} — {s.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Certificate Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="ACADEMIC_ACHIEVEMENT">Academic Achievement</option>
                  <option value="COURSE_COMPLETION">Course Completion</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="WORKSHOP">Workshop</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Issue Date</Label>
                <Input
                  type="date"
                  value={form.issueDate}
                  onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Issue Certificate</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
