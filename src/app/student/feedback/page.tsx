"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface FeedbackItem {
  id: string;
  category: string;
  targetName: string | null;
  rating: number;
  comments: string;
  isAnonymous: boolean;
  status: string;
  createdAt: string;
  responses: { id: string; responseText: string; responder: { name: string } }[];
}

export default function StudentFeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [form, setForm] = useState({
    category: "COURSE",
    targetName: "",
    rating: "5",
    comments: "",
    isAnonymous: false,
  });

  const load = async () => {
    const res = await fetch("/api/feedback");
    if (res.ok) {
      const d = await res.json();
      setItems(d.feedbacks || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, rating: Number(form.rating) }),
    });
    if (res.ok) {
      toast.success("Feedback submitted");
      setForm({ category: "COURSE", targetName: "", rating: "5", comments: "", isAnonymous: false });
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to submit feedback");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Feedback & Suggestions</h1>
        <p className="text-sm text-slate-500">
          Share feedback on teachers, courses, materials, or campus facilities
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              Submit Feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="TEACHER">Teacher</option>
                    <option value="COURSE">Course</option>
                    <option value="MATERIAL">Learning Materials</option>
                    <option value="FACILITY">Facilities</option>
                    <option value="OVERALL">Overall Experience</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Rating (1 - 5)</Label>
                  <Select
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                  >
                    <option value="5">5 — Excellent</option>
                    <option value="4">4 — Good</option>
                    <option value="3">3 — Average</option>
                    <option value="2">2 — Needs Improvement</option>
                    <option value="1">1 — Poor</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Subject / Teacher / Facility Name (Optional)</Label>
                <Input
                  value={form.targetName}
                  onChange={(e) => setForm({ ...form, targetName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Comments *</Label>
                <Input
                  value={form.comments}
                  onChange={(e) => setForm({ ...form, comments: e.target.value })}
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                />
                Submit anonymously (only authorized administrators can view identity)
              </label>
              <Button type="submit" className="w-full">
                Submit Feedback
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submission History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {items.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-100 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{f.category}</Badge>
                    <span className="flex items-center gap-0.5 font-semibold text-amber-600">
                      <Star className="h-3 w-3 fill-amber-500" /> {f.rating}/5
                    </span>
                  </div>
                  <Badge variant={f.status === "RESOLVED" ? "success" : "warning"}>
                    {f.status}
                  </Badge>
                </div>
                <p className="text-slate-700">{f.comments}</p>
                {f.responses.map((r) => (
                  <div key={r.id} className="rounded bg-indigo-50 p-2 text-indigo-900">
                    <strong>{r.responder.name}:</strong> {r.responseText}
                  </div>
                ))}
                <p className="text-[11px] text-slate-400">{formatDate(f.createdAt)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
