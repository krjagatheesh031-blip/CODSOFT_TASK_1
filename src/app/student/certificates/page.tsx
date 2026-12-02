"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, BadgeCheck, Download, ShieldCheck, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LmsEmptyState } from "@/components/lms/lms-empty-state";
import { formatDate } from "@/lib/utils";

interface CertItem {
  id: string;
  title: string;
  category: string;
  issuingOrg: string;
  issueDate: string;
  expiryDate: string | null;
  fileUrl: string | null;
  verificationId: string | null;
  isInstitutionIssued: boolean;
  status: string;
}

const CERT_CATS = [
  "INTERNSHIP",
  "COURSE_COMPLETION",
  "WORKSHOP",
  "TECHNICAL_CERTIFICATION",
  "PARTICIPATION",
  "ACADEMIC_ACHIEVEMENT",
];

export default function StudentCertificatesPage() {
  const [certs, setCerts] = useState<CertItem[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    category: "TECHNICAL_CERTIFICATION",
    issuingOrg: "",
    issueDate: new Date().toISOString().slice(0, 10),
    expiryDate: "",
    fileUrl: "",
  });

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/certificates");
    if (res.ok) setCerts((await res.json()).certificates || []);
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
      setForm((p) => ({ ...p, fileUrl: d.url }));
      toast.success("Certificate file uploaded");
    } else {
      toast.error(d.error || "Upload failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("External certificate submitted for verification");
      setOpen(false);
      load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to upload certificate");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#172554] to-[#0D9488] p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Certificates</h1>
          <p className="mt-1 text-sm text-teal-50">
            Digital credential previews, institutional seals, and verified external certificates
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setOpen(true)}
          className="bg-white text-[#172554] hover:bg-[#EEF2FF] font-semibold"
        >
          <Plus className="h-4 w-4" /> Upload Certificate
        </Button>
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl bg-[#EEF2FF]" />
      ) : certs.length === 0 ? (
        <LmsEmptyState
          title="No certificates available"
          description="Complete LMS courses or upload external certifications for verification."
          ctaLabel="Upload Certificate"
          onCtaClick={() => setOpen(true)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {certs.map((c) => (
            <div
              key={c.id}
              className="relative overflow-hidden rounded-2xl border-2 border-[#EEF2FF] bg-white p-5 shadow-sm transition-all hover:border-[#4338CA]/40 hover:shadow-md"
            >
              {/* Digital Certificate Preview Header */}
              <div className="flex items-start justify-between gap-2 border-b border-dashed border-slate-200 pb-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#0D9488] text-white shadow-sm">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge variant="outline" className="text-[10px]">
                        {c.category.replace(/_/g, " ")}
                      </Badge>
                      {c.isInstitutionIssued && (
                        <Badge className="bg-[#EEF2FF] text-[#4338CA] border-0 text-[10px]">
                          Institution Issued
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#172554]">{c.title}</h3>
                    <p className="text-xs text-[#64748B]">
                      {c.issuingOrg} · Issued {formatDate(c.issueDate)}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    c.status === "APPROVED"
                      ? "success"
                      : c.status === "REJECTED"
                      ? "destructive"
                      : "warning"
                  }
                >
                  {c.status}
                </Badge>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                {c.verificationId ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFBF1] px-2.5 py-1.5 font-mono font-semibold text-[#0D9488]">
                    <ShieldCheck className="h-3.5 w-3.5" /> {c.verificationId}
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                    <BadgeCheck className="h-3.5 w-3.5" /> Pending Verification ID
                  </span>
                )}

                {c.fileUrl && (
                  <Button asChild size="sm" variant="outline" className="border-[#4338CA]/30 text-[#4338CA]">
                    <a href={c.fileUrl} target="_blank" rel="noreferrer" download>
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload External Certificate</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label>Certificate Title *</Label>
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
                  {CERT_CATS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace(/_/g, " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Issuing Organization *</Label>
                <Input
                  value={form.issuingOrg}
                  onChange={(e) => setForm({ ...form, issuingOrg: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Issue Date *</Label>
                <Input
                  type="date"
                  value={form.issueDate}
                  onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Expiry Date (Optional)</Label>
                <Input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Upload PDF or Image</Label>
              <Input type="file" onChange={handleUpload} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#4338CA] text-white">
                {saving ? "Uploading..." : "Submit for Verification"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
