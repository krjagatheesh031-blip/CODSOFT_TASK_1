"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Upload, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LmsEmptyState } from "@/components/lms/lms-empty-state";
import { formatDate } from "@/lib/utils";

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  course: { code: string; title: string } | null;
  teacher: { fullName: string };
  submissions: {
    id: string;
    status: string;
    marksObtained: number | null;
    feedback: string | null;
    submittedAt: string;
    fileUrl: string | null;
  }[];
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [active, setActive] = useState<AssignmentItem | null>(null);
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/assignments");
    if (res.ok) {
      const d = await res.json();
      setAssignments(d.assignments || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const d = await res.json();
    setUploading(false);
    if (res.ok) {
      setFileUrl(d.url);
      toast.success("File uploaded");
    } else {
      toast.error(d.error || "Upload failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const res = await fetch(`/api/assignments/${active.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, fileUrl }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Submission failed");
      return;
    }
    toast.success("Assignment submitted!");
    setActive(null);
    load();
  };

  const getVisualStatus = (a: AssignmentItem) => {
    const sub = a.submissions?.[0];
    if (sub?.status === "GRADED")
      return { label: "Evaluated", variant: "success" as const, icon: CheckCircle2 };
    if (sub)
      return { label: "Submitted", variant: "default" as const, icon: Clock };
    if (new Date(a.dueDate) < new Date())
      return { label: "Overdue", variant: "destructive" as const, icon: AlertCircle };
    return { label: "Pending", variant: "warning" as const, icon: Clock };
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#172554] to-[#4338CA] p-6 text-white shadow-md">
        <h1 className="text-2xl font-extrabold tracking-tight">My Assignments</h1>
        <p className="mt-1 text-sm text-indigo-100">
          Track deadlines, submit coursework, and review teacher evaluations
        </p>
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl bg-[#EEF2FF]" />
      ) : assignments.length === 0 ? (
        <LmsEmptyState
          title="No assignments available"
          description="You are all caught up! New coursework assignments will appear here."
          ctaLabel="Explore Learning Hub"
          ctaHref="/student/learning"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((a) => {
            const sub = a.submissions?.[0];
            const st = getVisualStatus(a);
            const StatusIcon = st.icon;
            return (
              <Card
                key={a.id}
                className="rounded-2xl border-slate-200/80 transition-all hover:border-[#4338CA]/30 hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
                        <ClipboardList className="h-4 w-4 text-[#4338CA]" />
                        {a.title}
                      </CardTitle>
                      <CardDescription className="text-[#64748B]">
                        {a.course?.title || a.course?.code || "Class Work"} · {a.teacher.fullName} · Due{" "}
                        {formatDate(a.dueDate)}
                      </CardDescription>
                    </div>
                    <Badge variant={st.variant} className="inline-flex items-center gap-1">
                      <StatusIcon className="h-3 w-3" />
                      {st.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <p className="text-[#64748B] leading-relaxed">{a.description}</p>
                  {sub?.status === "GRADED" && (
                    <div className="rounded-xl bg-[#CCFBF1]/60 p-3 text-[#172554]">
                      <p className="font-bold text-[#0D9488]">
                        Marks: {sub.marksObtained} / {a.maxMarks}
                      </p>
                      {sub.feedback && <p className="mt-1 text-[#64748B]">Feedback: {sub.feedback}</p>}
                    </div>
                  )}
                  <Button
                    size="sm"
                    variant={sub ? "outline" : "default"}
                    className={
                      sub
                        ? "border-slate-200 text-[#172554] hover:bg-[#EEF2FF]"
                        : "bg-[#4338CA] text-white hover:bg-[#3730A3]"
                    }
                    onClick={() => {
                      setActive(a);
                      setContent("");
                      setFileUrl("");
                    }}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {sub ? "Resubmit Work" : "Submit Assignment"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(active)} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit — {active?.title}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Submission Notes / Solution Link</Label>
              <Input
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe your solution or paste repo link..."
              />
            </div>
            <div className="space-y-1">
              <Label>Attach File (PDF / Doc / Image)</Label>
              <Input type="file" onChange={handleFileUpload} disabled={uploading} />
              {fileUrl && <p className="text-xs text-[#16A34A]">Uploaded: {fileUrl}</p>}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setActive(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading} className="bg-[#4338CA] text-white">
                Submit
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
