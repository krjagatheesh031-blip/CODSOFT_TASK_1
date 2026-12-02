"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Clock, Trash2 } from "lucide-react";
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

interface EntryRow {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  classroom: string;
  class: { id: string; code: string; name: string };
  subject: { id: string; code: string; name: string };
  teacher: { id: string; fullName: string };
}

export default function AdminTimetablePage() {
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; code: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; code: string; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [filterClassId, setFilterClassId] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    classId: "",
    subjectId: "",
    teacherId: "",
    dayOfWeek: "MONDAY",
    startTime: "10:00",
    endTime: "11:00",
    classroom: "Room-105",
  });

  const load = async () => {
    const params = filterClassId ? `?classId=${filterClassId}` : "";
    const [ttRes, cRes, sRes, tRes] = await Promise.all([
      fetch(`/api/timetable${params}`),
      fetch("/api/classes"),
      fetch("/api/subjects"),
      fetch("/api/teachers"),
    ]);
    if (ttRes.ok) setEntries((await ttRes.json()).entries || []);
    if (cRes.ok) {
      const cList = (await cRes.json()).classes || [];
      setClasses(cList);
      if (!form.classId && cList[0]) setForm((p) => ({ ...p, classId: cList[0].id }));
    }
    if (sRes.ok) {
      const sList = (await sRes.json()).subjects || [];
      setSubjects(sList);
      if (!form.subjectId && sList[0]) setForm((p) => ({ ...p, subjectId: sList[0].id }));
    }
    if (tRes.ok) {
      const tList = (await tRes.json()).teachers || [];
      setTeachers(tList);
      if (!form.teacherId && tList[0]) setForm((p) => ({ ...p, teacherId: tList[0].id }));
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClassId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/timetable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Timetable entry added and students notified");
      setOpen(false);
      load();
    } else {
      toast.error(d.error || "Scheduling conflict detected");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/timetable?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Entry removed");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Timetable Management
          </h1>
          <p className="text-sm text-slate-500">
            Configure weekly schedules with automatic teacher, class, and classroom conflict detection
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            className="w-44"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </Select>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Slot
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            Published Schedule ({entries.length} slots)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Day</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Room</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Badge variant="outline">{e.dayOfWeek}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {e.startTime} - {e.endTime}
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">{e.class.code}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    {e.subject.code} — {e.subject.name}
                  </TableCell>
                  <TableCell>{e.teacher.fullName}</TableCell>
                  <TableCell>{e.classroom}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(e.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Timetable Slot</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Class *</Label>
                <Select
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Subject *</Label>
                <Select
                  value={form.subjectId}
                  onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Teacher *</Label>
                <Select
                  value={form.teacherId}
                  onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Day *</Label>
                <Select
                  value={form.dayOfWeek}
                  onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
                >
                  {["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Start Time *</Label>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>End Time *</Label>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Classroom *</Label>
                <Input
                  value={form.classroom}
                  onChange={(e) => setForm({ ...form, classroom: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Slot</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
