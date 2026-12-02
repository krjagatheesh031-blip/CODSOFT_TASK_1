"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Megaphone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";

interface AnnouncementRow {
  id: string;
  title: string;
  description: string;
  category: string;
  targetRole: string;
  publishedAt: string;
  createdBy: { name: string; role: string };
}

export function AnnouncementsManager() {
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Academic",
    targetRole: "ALL",
  });

  const load = async () => {
    const res = await fetch("/api/announcements");
    if (res.ok) setItems((await res.json()).announcements || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Announcement published and notifications sent!");
      setOpen(false);
      setForm({ title: "", description: "", category: "Academic", targetRole: "ALL" });
      load();
    } else {
      toast.error("Failed to publish announcement");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Announcements</h1>
          <p className="text-sm text-slate-500">
            Broadcast institutional updates and send real-time notifications
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Publish Announcement
        </Button>
      </div>

      <div className="space-y-4">
        {items.map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex gap-2 mb-1">
                    <Badge variant="default">{a.category}</Badge>
                    <Badge variant="outline">Audience: {a.targetRole}</Badge>
                  </div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Megaphone className="h-4 w-4 text-indigo-600" />
                    {a.title}
                  </CardTitle>
                  <CardDescription>
                    By {a.createdBy.name} · {formatDate(a.publishedAt)}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">{a.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish Announcement</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePublish} className="space-y-3">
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
                <Label>Category</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Target Audience</Label>
                <Select
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                >
                  <option value="ALL">All Users</option>
                  <option value="STUDENT">Students Only</option>
                  <option value="TEACHER">Teachers Only</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Message *</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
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
