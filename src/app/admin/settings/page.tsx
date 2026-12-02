"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shield, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

interface YearRow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export default function SettingsPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [years, setYears] = useState<YearRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [uRes, yRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/academic-years"),
      ]);
      const [uData, yData] = await Promise.all([uRes.json(), yRes.json()]);
      setUsers(uData.users || []);
      setYears(yData.academicYears || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleUser = async (user: UserRow) => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, isActive: !user.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to update user");
      return;
    }
    toast.success(`${user.name} is now ${!user.isActive ? "Active" : "Disabled"}`);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          System Settings & User Accounts
        </h1>
        <p className="text-sm text-slate-500">
          Manage user access permissions and academic year configurations
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600" />
            Academic Years
          </CardTitle>
          <CardDescription>Configured institutional academic terms</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {years.map((y) => (
            <div
              key={y.id}
              className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-2.5 text-sm"
            >
              <div>
                <p className="font-semibold text-slate-900">{y.name}</p>
                <p className="text-xs text-slate-500">
                  {formatDate(y.startDate)} — {formatDate(y.endDate)}
                </p>
              </div>
              {y.isCurrent && <Badge variant="success">Current</Badge>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-purple-600" />
            User Accounts & Role-Based Access
          </CardTitle>
          <CardDescription>Enable or disable institutional login accounts</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-slate-400">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium text-slate-900">{u.name}</TableCell>
                    <TableCell className="text-xs text-slate-500">{u.email}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.role === "ADMIN"
                            ? "default"
                            : u.role === "TEACHER"
                            ? "secondary"
                            : "teal"
                        }
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.isActive ? "success" : "destructive"}>
                        {u.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleUser(u)}
                      >
                        {u.isActive ? "Disable" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
