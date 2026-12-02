"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface FeedbackRow {
  id: string;
  category: string;
  targetName: string | null;
  rating: number;
  comments: string;
  isAnonymous: boolean;
  status: string;
  createdAt: string;
  student: { studentId: string; fullName: string };
  responses: { id: string; responseText: string; responder: { name: string } }[];
}

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<FeedbackRow[]>([]);
  const [category, setCategory] = useState("");
  const [responding, setResponding] = useState<FeedbackRow | null>(null);
  const [responseText, setResponseText] = useState("");

  const load = async () => {
    const params = category ? `?category=${category}` : "";
    const res = await fetch(`/api/feedback${params}`);
    if (res.ok) setItems((await res.json()).feedbacks || []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!responding) return;
    const res = await fetch(`/api/feedback/${responding.id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ responseText, status: "RESOLVED" }),
    });
    if (res.ok) {
      toast.success("Response sent and feedback resolved");
      setResponding(null);
      setResponseText("");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Feedback Administration
          </h1>
          <p className="text-sm text-slate-500">
            Review ratings, respond to student feedback, and track resolution status
          </p>
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-48"
        >
          <option value="">All Categories</option>
          <option value="TEACHER">Teacher</option>
          <option value="COURSE">Course</option>
          <option value="MATERIAL">Materials</option>
          <option value="FACILITY">Facilities</option>
          <option value="OVERALL">Overall</option>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((f) => (
          <Card key={f.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{f.category}</Badge>
                  {f.isAnonymous && <Badge variant="secondary">Anonymous Flag</Badge>}
                </div>
                <Badge variant={f.status === "RESOLVED" ? "success" : "warning"}>
                  {f.status}
                </Badge>
              </div>
              <CardTitle className="mt-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-indigo-600" />
                  {f.targetName || "General Feedback"}
                </span>
                <span className="flex items-center gap-1 text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-500" /> {f.rating}/5
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <p className="text-slate-700">{f.comments}</p>
              <p className="text-slate-400">
                Submitted by {f.student.fullName} ({f.student.studentId}) ·{" "}
                {formatDate(f.createdAt)}
              </p>
              {f.responses.map((r) => (
                <div key={r.id} className="rounded bg-indigo-50 p-2 text-indigo-900">
                  <strong>{r.responder.name}:</strong> {r.responseText}
                </div>
              ))}
              {f.status !== "RESOLVED" && (
                <Button size="sm" variant="secondary" onClick={() => setResponding(f)}>
                  Respond & Resolve
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={Boolean(responding)} onOpenChange={(o) => !o && setResponding(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Respond to Feedback</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRespond} className="space-y-3">
            <Input
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Write administrative response..."
              required
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResponding(null)}>
                Cancel
              </Button>
              <Button type="submit">Send & Mark Resolved</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
