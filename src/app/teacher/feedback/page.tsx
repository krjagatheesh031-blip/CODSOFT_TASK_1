"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface FeedbackRow {
  id: string;
  category: string;
  targetName: string | null;
  rating: number;
  comments: string;
  status: string;
  createdAt: string;
  student: { fullName: string };
}

export default function TeacherFeedbackPage() {
  const [items, setItems] = useState<FeedbackRow[]>([]);

  useEffect(() => {
    fetch("/api/feedback")
      .then((r) => r.json())
      .then((d) => setItems(d.feedbacks || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Feedback</h1>
        <p className="text-sm text-slate-500">Course and teaching feedback from students</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((f) => (
          <Card key={f.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Badge variant="outline">{f.category}</Badge>
                <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-500" /> {f.rating}/5
                </span>
              </div>
              <CardTitle className="mt-2 flex items-center gap-2 text-sm">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                {f.targetName || "General Feedback"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p className="text-slate-700">{f.comments}</p>
              <p className="text-slate-400">
                By {f.student.fullName} · {formatDate(f.createdAt)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
