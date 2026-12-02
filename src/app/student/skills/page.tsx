"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Sparkles,
  Code2,
  Database,
  Cloud,
  Brain,
  Terminal,
  MessageSquare,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface SkillOpt {
  id: string;
  name: string;
  category: "TECHNICAL" | "PROFESSIONAL";
}

interface StudentSkillItem {
  id: string;
  proficiency: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
  experienceMonths: number | null;
  evidenceUrl: string | null;
  status: string;
  skill: SkillOpt;
}

const SCORE_MAP: Record<string, number> = {
  BEGINNER: 25,
  INTERMEDIATE: 50,
  ADVANCED: 75,
  EXPERT: 100,
};

function getTechIcon(name: string, category: string) {
  const n = name.toLowerCase();
  if (category === "PROFESSIONAL") return MessageSquare;
  if (n.includes("sql") || n.includes("database")) return Database;
  if (n.includes("cloud")) return Cloud;
  if (n.includes("ai") || n.includes("machine")) return Brain;
  if (n.includes("java") || n.includes("python") || n.includes("react") || n.includes("node"))
    return Code2;
  return Terminal;
}

export default function StudentSkillsPage() {
  const [skills, setSkills] = useState<StudentSkillItem[]>([]);
  const [catalog, setCatalog] = useState<SkillOpt[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    skillId: "",
    customSkillName: "",
    category: "TECHNICAL",
    proficiency: "INTERMEDIATE",
    experienceMonths: "6",
    evidenceUrl: "",
  });

  const load = async () => {
    const [sRes, cRes] = await Promise.all([
      fetch("/api/skills/student"),
      fetch("/api/skills"),
    ]);
    if (sRes.ok) setSkills((await sRes.json()).studentSkills || []);
    if (cRes.ok) setCatalog((await cRes.json()).skills || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/skills/student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Skill saved and submitted for teacher assessment");
      setOpen(false);
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to save skill");
    }
  };

  const chartData = skills.map((s) => ({
    name: s.skill.name,
    score: SCORE_MAP[s.proficiency] || 25,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#172554] to-[#4338CA] p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Skills Portfolio</h1>
          <p className="mt-1 text-sm text-indigo-100">
            Track technical & professional competencies and teacher verifications
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setOpen(true)}
          className="bg-white text-[#172554] hover:bg-[#EEF2FF] font-semibold"
        >
          <Plus className="h-4 w-4" /> Add Skill
        </Button>
      </div>

      {chartData.length > 0 && (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-[#172554]">
              <Sparkles className="h-4 w-4 text-[#4338CA]" />
              Skill Proficiency Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="score" name="Proficiency %" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((s) => {
          const Icon = getTechIcon(s.skill.name, s.skill.category);
          const pct = SCORE_MAP[s.proficiency] || 25;
          return (
            <Card key={s.id} className="rounded-2xl transition-all hover:shadow-md">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-[#172554]">{s.skill.name}</p>
                      <span className="text-[11px] text-[#64748B]">{s.skill.category}</span>
                    </div>
                  </div>
                  <Badge variant={s.status === "VERIFIED" ? "teal" : "warning"}>
                    {s.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-semibold text-[#4338CA]">{s.proficiency}</span>
                  {s.experienceMonths && <span>{s.experienceMonths} months exp</span>}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add / Update Skill</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <Label>Select Standard Skill</Label>
              <Select
                value={form.skillId}
                onChange={(e) => setForm({ ...form, skillId: e.target.value })}
              >
                <option value="">-- Or enter custom skill below --</option>
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.category})
                  </option>
                ))}
              </Select>
            </div>
            {!form.skillId && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Custom Skill Name *</Label>
                  <Input
                    value={form.customSkillName}
                    onChange={(e) => setForm({ ...form, customSkillName: e.target.value })}
                    required={!form.skillId}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="TECHNICAL">Technical</option>
                    <option value="PROFESSIONAL">Professional</option>
                  </Select>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Proficiency</Label>
                <Select
                  value={form.proficiency}
                  onChange={(e) => setForm({ ...form, proficiency: e.target.value })}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="EXPERT">Expert</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Experience (Months)</Label>
                <Input
                  type="number"
                  value={form.experienceMonths}
                  onChange={(e) => setForm({ ...form, experienceMonths: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Project / Portfolio Link (Optional)</Label>
              <Input
                value={form.evidenceUrl}
                onChange={(e) => setForm({ ...form, evidenceUrl: e.target.value })}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#4338CA] text-white">
                Save Skill
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
