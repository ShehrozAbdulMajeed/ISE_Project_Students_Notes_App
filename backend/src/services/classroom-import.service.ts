
import { google } from "googleapis";
import {
  ClassroomConnectionStatus,
  DeadlineSource,
} from "@prisma/client";
import prisma from "../config/database";
import { decryptToken, encryptToken } from "../utils/token-encryption";

function getDueDate(
  dueDate?: { year?: number | null; month?: number | null; day?: number | null } | null,
  dueTime?: {
    hours?: number | null;
    minutes?: number | null;
    seconds?: number | null;
  } | null
): Date | null {
  if (!dueDate?.year || !dueDate.month || !dueDate.day) {
    return null;
  }

  // Classroom date-only deadlines default to 11:59 PM.
  return new Date(
    dueDate.year,
    dueDate.month - 1,
    dueDate.day,
    dueTime?.hours ?? 23,
    dueTime?.minutes ?? 59,
    dueTime?.seconds ?? 0
  );
}

export async function importClassroomAssignments(userId: string) {
  const integration = await prisma.classroomIntegration.findUnique({
    where: { userId },
  });

  if (!integration) {
    throw new Error("Google Classroom is not connected.");
  }

  if (integration.status !== ClassroomConnectionStatus.CONNECTED) {
    throw new Error("Google Classroom requires reconnection.");
  }

  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  auth.setCredentials({
    access_token: decryptToken(integration.accessTokenEncrypted),
    refresh_token: integration.refreshTokenEncrypted
      ? decryptToken(integration.refreshTokenEncrypted)
      : undefined,
    expiry_date: integration.tokenExpiresAt?.getTime(),
  });

  const classroom = google.classroom({
    version: "v1",
    auth,
  });

  let importedCourses = 0;
  let importedAssignments = 0;

  try {
    // Refresh the access token if necessary.
    await auth.getAccessToken();

    let coursePageToken: string | undefined;

    do {
      const courseResponse = await classroom.courses.list({
        pageSize: 100,
        pageToken: coursePageToken,
      });

      const courses = courseResponse.data.courses ?? [];

      for (const classroomCourse of courses) {
        if (!classroomCourse.id) continue;

        // Find or create the corresponding application course.
        let course = await prisma.course.findFirst({
          where: {
            user_id: userId,
            classroom_id: classroomCourse.id,
          },
        });

        if (course) {
          course = await prisma.course.update({
            where: { id: course.id },
            data: {
              name: classroomCourse.name || course.name,
            },
          });
        } else {
          course = await prisma.course.create({
            data: {
              user_id: userId,
              name: classroomCourse.name || "Untitled course",
              classroom_id: classroomCourse.id,
            },
          });

          importedCourses++;
        }

        // Retrieve coursework belonging to this course.
        let courseworkPageToken: string | undefined;

        do {
          const courseworkResponse =
            await classroom.courses.courseWork.list({
              courseId: classroomCourse.id,
              pageSize: 100,
              pageToken: courseworkPageToken,
              courseWorkStates: ["PUBLISHED"],
            });

          const assignments = courseworkResponse.data.courseWork ?? [];

          for (const assignment of assignments) {
            if (!assignment.id) continue;

            const existingDeadline = await prisma.deadline.findFirst({
              where: {
                user_id: userId,
                course_id: course.id,
                classroom_id: assignment.id,
                source: DeadlineSource.CLASSROOM,
              },
            });

            const dueAt = getDueDate(
              assignment.dueDate,
              assignment.dueTime
            );

            if (existingDeadline) {
              // Update imported information without changing completion.
              await prisma.deadline.update({
                where: { id: existingDeadline.id },
                data: {
                  title: assignment.title || existingDeadline.title,
                  due_at: dueAt,
                },
              });
            } else {
              await prisma.deadline.create({
                data: {
                  user_id: userId,
                  course_id: course.id,
                  title: assignment.title || "Untitled assignment",
                  due_at: dueAt,
                  source: DeadlineSource.CLASSROOM,
                  classroom_id: assignment.id,
                },
              });

              importedAssignments++;
            }
          }

          courseworkPageToken =
            courseworkResponse.data.nextPageToken ?? undefined;
        } while (courseworkPageToken);
      }

      coursePageToken =
        courseResponse.data.nextPageToken ?? undefined;
    } while (coursePageToken);

    // Save refreshed credentials if Google refreshed them.
    const credentials = auth.credentials;

    await prisma.classroomIntegration.update({
      where: { userId },
      data: {
        accessTokenEncrypted: credentials.access_token
          ? encryptToken(credentials.access_token)
          : integration.accessTokenEncrypted,
        refreshTokenEncrypted: credentials.refresh_token
          ? encryptToken(credentials.refresh_token)
          : integration.refreshTokenEncrypted,
        tokenExpiresAt: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : integration.tokenExpiresAt,
        status: ClassroomConnectionStatus.CONNECTED,
        lastSuccessfulSyncAt: new Date(),
      },
    });

    return {
      success: true,
      importedCourses,
      importedAssignments,
      message: "Google Classroom assignments imported successfully.",
    };
  } catch (error) {
    console.error("Classroom import failed:", error);
    throw new Error("Failed to import Google Classroom assignments.");
  }
}
