"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trophy, Check, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface AchievementRow {
  id: string;
  title: string;
  description: string;
  category: string;
  achievementDate: string;
  organization: string;
  evidenceUrl: string | null;
  status: string;
  student: { studentId: string; fullName: string; class: { code: string } };
}

export function AchievementReviewer() {
  const [items, setItems] = useState<AchievementRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/achievements");
    if (res.ok) setItems((await res.json()).achievements || []);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/achievements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Achievement ${status.toLowerCase()}`);
      load();
    } else {
      toast.error("Failed to update status");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Achievement Verification
        </h1>
        <p className="text-sm text-slate-500">
          Review student achievement submissions and supporting evidence
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    {a.title}
                  </CardTitle>
                  <CardDescription>
                    {a.student.fullName} ({a.student.studentId}) · {a.student.class.code} ·{" "}
                    {formatDate(a.achievementDate)}
                  </CardDescription>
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
            <CardContent className="space-y-3 text-xs">
              <p className="text-slate-600">{a.description}</p>
              <p className="text-slate-500">Organization: {a.organization}</p>
              {a.evidenceUrl && (
                <a
                  href={a.evidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                >
                  Inspect Evidence <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {a.status === "PENDING" && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={() => review(a.id, "APPROVED")}>
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => review(a.id, "REJECTED")}>
                    <X className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
