"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Search, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface VerifiedCert {
  title: string;
  category: string;
  issuingOrg: string;
  issueDate: string;
  verificationId: string;
  student: {
    studentId: string;
    fullName: string;
    department: { name: string };
  };
}

export default function VerifyCertificatePage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<VerifiedCert | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/certificates/verify?code=${encodeURIComponent(code.trim())}`);
      const d = await res.json();
      if (res.ok && d.valid) {
        setResult(d.certificate);
      } else {
        setError(d.error || "Certificate not found");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">
            <ArrowLeft className="h-4 w-4" /> Back to EduManage
          </Link>
        </Button>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <ShieldCheck className="h-5 w-5 text-teal-600" />
              Certificate Verification
            </CardTitle>
            <CardDescription>
              Enter an EduManage Certificate Verification ID (e.g. EDU-CERT-2026-0001)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleVerify} className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="EDU-CERT-2026-0001"
                required
              />
              <Button type="submit" disabled={loading}>
                <Search className="h-4 w-4" /> Verify
              </Button>
            </form>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <XCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {result && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                  <CheckCircle2 className="h-5 w-5" />
                  Valid Verified Certificate
                </div>
                <p className="font-bold text-slate-900 text-base">{result.title}</p>
                <p className="text-xs text-slate-600">
                  Awarded to <strong>{result.student.fullName}</strong> ({result.student.studentId}) ·{" "}
                  {result.student.department.name}
                </p>
                <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                  <span>Issued by {result.issuingOrg}</span>
                  <Badge variant="teal">{formatDate(result.issueDate)}</Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
