import { CourseManager } from "@/components/lms/course-manager";

export default function AdminCoursesPage() {
  return <CourseManager isAdmin={true} />;
}
