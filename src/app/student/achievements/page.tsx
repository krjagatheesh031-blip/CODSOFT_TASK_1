"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trophy, Medal, Star, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LmsEmptyState } from "@/components/lms/lms-empty-state";
import { formatDate } from "@/lib/utils";

interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  achievementDate: string;
  organization: string;
  evidenceUrl: string | null;
  status: string;
  reviewComment: string | null;
}

const CATEGORIES = [
  "ACADEMIC_EXCELLENCE",
  "HACKATHON_PARTICIPATION",
  "HACKATHON_WINNER",
  "TECHNICAL_COMPETITION",
  "SPORTS",
  "CULTURAL_ACTIVITIES",
  "LEADERSHIP",
  "VOLUNTEERING",
  "RESEARCH_PUBLICATIONS",
  "OTHER",
];

function getBadgeVisual(category: string) {
  if (category.includes("WINNER")) return { icon: Trophy, bg: "bg-amber-100", color: "text-[#D97706]" };
  if (category.includes("ACADEMIC")) return { icon: Star, bg: "bg-[#EEF2FF]", color: "text-[#4338CA]" };
  return { icon: Medal, bg: "bg-[#CCFBF1]", color: "text-[#0D9488]" };
}

export default function StudentAchievementsPage() {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "HACKATHON_PARTICIPATION",
    achievementDate: new Date().toISOString().slice(0, 10),
    organization: "",
    evidenceUrl: "",
  });

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/achievements");
    if (res.ok) setItems((await res.json()).achievements || []);
    setLoading(false);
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
      setForm((p) => ({ ...p, evidenceUrl: d.url }));
      toast.success("Evidence uploaded");
    } else {
      toast.error(d.error || "Upload failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/achievements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Achievement submitted for verification");
      setOpen(false);
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to submit");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#172554] via-[#4338CA] to-[#0D9488] p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Achievement Gallery</h1>
          <p className="mt-1 text-sm text-indigo-100">
            Showcase hackathons, academic honors, and verified campus milestones
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setOpen(true)}
          className="bg-white text-[#172554] hover:bg-[#EEF2FF] font-semibold"
        >
          <Plus className="h-4 w-4" /> Add Achievement
        </Button>
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl bg-[#EEF2FF]" />
      ) : items.length === 0 ? (
        <LmsEmptyState
          title="No achievements added yet"
          description="Submit your hackathon wins, academic awards, and competition badges for verification."
          ctaLabel="Add First Achievement"
          onCtaClick={() => setOpen(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((a) => {
            const visual = getBadgeVisual(a.category);
            const Icon = visual.icon;
            return (
              <Card key={a.id} className="rounded-2xl transition-all hover:shadow-md">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${visual.bg} ${visual.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <Badge variant="outline" className="mb-1 text-[10px]">
                          {a.category.replace(/_/g, " ")}
                        </Badge>
                        <CardTitle className="text-base text-[#172554]">{a.title}</CardTitle>
                        <CardDescription className="text-[#64748B]">
                          {a.organization} · {formatDate(a.achievementDate)}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant={
                        a.status === "APPROVED"
                          ? "success"
                          : a.status === "REJECTED"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {a.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-[#64748B]">{a.description}</p>
                  {a.reviewComment && (
                    <p className="rounded-lg bg-[#EEF2FF] p-2.5 text-[#172554]">
                      Reviewer note: {a.reviewComment}
                    </p>
                  )}
                  {a.evidenceUrl && (
                    <a
                      href={a.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#4338CA] hover:underline"
                    >
                      View Supporting Evidence <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Achievement for Verification</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category *</Label>
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={form.achievementDate}
                  onChange={(e) => setForm({ ...form, achievementDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Issuing / Organizing Body *</Label>
              <Input
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                required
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
            <div className="space-y-1">
              <Label>Supporting Certificate / Image</Label>
              <Input type="file" onChange={handleUpload} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#4338CA] text-white">
                {saving ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
