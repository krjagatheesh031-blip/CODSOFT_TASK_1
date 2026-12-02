"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface StudentSkillRow {
  id: string;
  proficiency: string;
  experienceMonths: number | null;
  status: string;
  skill: { name: string; category: string };
  student: { studentId: string; fullName: string; class: { code: string } };
}

export function SkillAssessor() {
  const [rows, setRows] = useState<StudentSkillRow[]>([]);
  const [assessing, setAssessing] = useState<StudentSkillRow | null>(null);
  const [proficiency, setProficiency] = useState("INTERMEDIATE");
  const [status, setStatus] = useState("VERIFIED");
  const [comments, setComments] = useState("");

  const load = async () => {
    const res = await fetch("/api/skills/student");
    if (res.ok) setRows((await res.json()).studentSkills || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessing) return;
    const res = await fetch("/api/skills/assess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentSkillId: assessing.id,
        assignedProficiency: proficiency,
        status,
        comments,
      }),
    });
    if (res.ok) {
      toast.success("Skill assessment saved");
      setAssessing(null);
      load();
    } else {
      toast.error("Failed to assess skill");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Skill Assessment & Verification
        </h1>
        <p className="text-sm text-slate-500">
          Evaluate student-submitted skills, assign proficiency levels, and verify competencies
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-purple-600" />
            Student Skill Submissions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Skill</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Proficiency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-medium">{r.student.fullName}</p>
                    <p className="text-xs text-slate-400">
                      {r.student.studentId} · {r.student.class.code}
                    </p>
                  </TableCell>
                  <TableCell className="font-medium">{r.skill.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.skill.category}</Badge>
                  </TableCell>
                  <TableCell>{r.proficiency}</TableCell>
                  <TableCell>
                    <Badge variant={r.status === "VERIFIED" ? "success" : "warning"}>
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setAssessing(r);
                        setProficiency(r.proficiency);
                        setStatus("VERIFIED");
                        setComments("");
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Assess
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(assessing)} onOpenChange={(o) => !o && setAssessing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Assess {assessing?.skill.name} — {assessing?.student.fullName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAssess} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Assigned Proficiency</Label>
                <Select value={proficiency} onChange={(e) => setProficiency(e.target.value)}>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="EXPERT">Expert</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Verification Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="VERIFIED">Verified</option>
                  <option value="NEEDS_IMPROVEMENT">Needs Improvement</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Comments / Improvement Suggestions</Label>
              <Input
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Notes for student..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAssessing(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Assessment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
