import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSession, getDashboardPath } from "@/lib/auth";

export default async function UnauthorizedPage() {
  const session = await getSession();
  const homePath = session ? getDashboardPath(session.role) : "/login";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        You do not have permission to view this page. Your current role is restricted from
        accessing this resource.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href={homePath}>
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
