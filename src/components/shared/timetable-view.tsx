"use client";

import { useEffect, useState } from "react";
import { Clock, MapPin, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Entry {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  classroom: string;
  class: { code: string; name: string };
  subject: { code: string; name: string };
  teacher: { fullName: string };
}

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

export function TimetableView({ title = "Weekly Timetable" }: { title?: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [viewMode, setViewMode] = useState<"weekly" | "daily">("weekly");
  const [selectedDay, setSelectedDay] = useState("MONDAY");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/timetable")
      .then((r) => r.json())
      .then((d) => setEntries(d.entries || []))
      .finally(() => setLoading(false));
  }, []);

  const daysToShow = viewMode === "weekly" ? DAYS : [selectedDay];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">Scheduled classes, classrooms, and instructors</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "weekly" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("weekly")}
          >
            Weekly View
          </Button>
          <Button
            variant={viewMode === "daily" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("daily")}
          >
            Daily View
          </Button>
        </div>
      </div>

      {viewMode === "daily" && (
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <Button
              key={d}
              size="sm"
              variant={selectedDay === d ? "secondary" : "outline"}
              onClick={() => setSelectedDay(d)}
            >
              {d.slice(0, 3)}
            </Button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {daysToShow.map((day) => {
            const dayEntries = entries.filter((e) => e.dayOfWeek === day);
            return (
              <Card key={day}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-indigo-700">{day}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {dayEntries.length === 0 ? (
                    <p className="text-xs text-slate-400">No classes scheduled</p>
                  ) : (
                    dayEntries.map((e) => (
                      <div
                        key={e.id}
                        className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <Badge variant="default">{e.subject.code}</Badge>
                          <span className="flex items-center gap-1 font-medium text-slate-700">
                            <Clock className="h-3 w-3 text-indigo-600" />
                            {e.startTime} - {e.endTime}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900 text-sm">{e.subject.name}</p>
                        <div className="flex items-center justify-between text-slate-500 pt-1">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" /> {e.teacher.fullName}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {e.classroom} ({e.class.code})
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
