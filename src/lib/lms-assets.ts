export function getCourseThumbnail(course: {
  thumbnailUrl?: string | null;
  category?: string;
  title?: string;
}): string {
  if (course.thumbnailUrl && course.thumbnailUrl.trim().length > 0) {
    return course.thumbnailUrl;
  }
  const text = `${course.category || ""} ${course.title || ""}`.toLowerCase();
  if (text.includes("python")) return "/images/lms/course-python.svg";
  if (text.includes("java") && !text.includes("javascript")) return "/images/lms/course-java.svg";
  if (text.includes("ai") || text.includes("artificial") || text.includes("machine"))
    return "/images/lms/course-ai.jpg";
  if (text.includes("cloud")) return "/images/lms/course-cloud.svg";
  if (text.includes("data")) return "/images/lms/course-data.svg";
  if (text.includes("security") || text.includes("cyber")) return "/images/lms/course-security.svg";
  if (text.includes("design") || text.includes("ui")) return "/images/lms/course-design.svg";
  return "/images/lms/course-web.jpg";
}
