"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Briefcase, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface InternshipItem {
  id: string;
  title: string;
  companyName: string;
  location: string;
  isRemote: boolean;
  stipend: string | null;
  duration: string;
  description: string;
  requiredSkills: string[];
  eligibility: string;
  deadline: string;
  applications: { id: string; status: string; appliedAt: string }[];
}

export default function StudentInternshipsPage() {
  const [items, setItems] = useState<InternshipItem[]>([]);
  const [applying, setApplying] = useState<InternshipItem | null>(null);
  const [resumeUrl, setResumeUrl] = useState("");
  const [coverNote, setCoverNote] = useState("");

  const load = async () => {
    const res = await fetch("/api/internships");
    if (res.ok) {
      const d = await res.json();
      setItems(d.internships || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setResumeUrl(d.url);
      toast.success("Resume uploaded");
    } else {
      toast.error(d.error || "Upload failed");
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applying) return;
    const res = await fetch("/api/internships/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        internshipId: applying.id,
        resumeUrl,
        coverNote,
      }),
    });
    if (res.ok) {
      toast.success("Application submitted!");
      setApplying(null);
      load();
    } else {
      toast.error("Failed to apply");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Internships & Career Development
        </h1>
        <p className="text-sm text-slate-500">
          Explore curated industry internships and track your application progress
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {items.map((item) => {
          const app = item.applications?.[0];
          return (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Briefcase className="h-4 w-4 text-indigo-600" />
                      {item.title}
                    </CardTitle>
                    <CardDescription>
                      {item.companyName} · {item.duration} {item.stipend ? `· ${item.stipend}` : ""}
                    </CardDescription>
                  </div>
                  {app && (
                    <Badge variant={app.status === "SELECTED" || app.status === "COMPLETED" ? "success" : "default"}>
                      {app.status.replace("_", " ")}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-slate-600">{item.description}</p>
                <div className="flex flex-wrap gap-1">
                  {item.requiredSkills.map((sk) => (
                    <Badge key={sk} variant="teal">
                      {sk}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {item.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Deadline: {formatDate(item.deadline)}
                  </span>
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  variant={app ? "outline" : "default"}
                  disabled={Boolean(app)}
                  onClick={() => {
                    setApplying(item);
                    setResumeUrl("");
                    setCoverNote("");
                  }}
                >
                  {app ? `Applied (${app.status.replace("_", " ")})` : "Apply Now"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={Boolean(applying)} onOpenChange={(o) => !o && setApplying(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply for {applying?.title}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleApply} className="space-y-3">
            <div className="space-y-1">
              <Label>Upload Resume (PDF / DOCX)</Label>
              <Input type="file" onChange={handleUpload} />
            </div>
            <div className="space-y-1">
              <Label>Cover Note</Label>
              <Input
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Briefly describe why you are a strong fit..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setApplying(null)}>
                Cancel
              </Button>
              <Button type="submit">Submit Application</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
