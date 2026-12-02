"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface ApplicationRow {
  id: string;
  status: string;
  resumeUrl: string | null;
  student: { studentId: string; fullName: string; class: { code: string } };
}

interface InternshipRow {
  id: string;
  title: string;
  companyName: string;
  location: string;
  duration: string;
  stipend: string | null;
  deadline: string;
  applications: ApplicationRow[];
}

const APP_STATUSES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "SELECTED",
  "REJECTED",
  "COMPLETED",
];

export default function AdminInternshipsPage() {
  const [items, setItems] = useState<InternshipRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    companyName: "",
    location: "Remote",
    isRemote: true,
    stipend: "$800 / month",
    duration: "3 Months",
    description: "",
    skillsCsv: "React, TypeScript, SQL",
    eligibility: "Open to all active students",
    deadline: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
  });

  const load = async () => {
    const res = await fetch("/api/internships");
    if (res.ok) setItems((await res.json()).internships || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/internships", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        requiredSkills: form.skillsCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      toast.success("Internship published");
      setOpen(false);
      load();
    } else {
      toast.error("Failed to publish internship");
    }
  };

  const updateAppStatus = async (appId: string, status: string) => {
    const res = await fetch(`/api/internships/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success("Application status updated and student notified");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Internship Administration
          </h1>
          <p className="text-sm text-slate-500">
            Publish internship opportunities and manage student applications
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Post Internship
        </Button>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Briefcase className="h-4 w-4 text-indigo-600" />
                    {item.title} — {item.companyName}
                  </CardTitle>
                  <CardDescription>
                    {item.location} · {item.duration} · Deadline {formatDate(item.deadline)}
                  </CardDescription>
                </div>
                <Badge variant="outline">{item.applications.length} Applicants</Badge>
              </div>
            </CardHeader>
            {item.applications.length > 0 && (
              <CardContent className="space-y-2 text-xs">
                {item.applications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2.5"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {app.student.fullName} ({app.student.studentId} · {app.student.class.code})
                      </p>
                      {app.resumeUrl && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:underline"
                        >
                          View Resume
                        </a>
                      )}
                    </div>
                    <Select
                      value={app.status}
                      onChange={(e) => updateAppStatus(app.id, e.target.value)}
                      className="w-44 h-8 text-xs"
                    >
                      {APP_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace("_", " ")}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Post Internship Opportunity</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Role Title *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Company Name *</Label>
                <Input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Location</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Duration</Label>
                <Input
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Stipend</Label>
                <Input
                  value={form.stipend}
                  onChange={(e) => setForm({ ...form, stipend: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Required Skills (comma separated)</Label>
              <Input
                value={form.skillsCsv}
                onChange={(e) => setForm({ ...form, skillsCsv: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Description *</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Eligibility</Label>
                <Input
                  value={form.eligibility}
                  onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Deadline *</Label>
                <Input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
