import { PrismaClient, DeadlineSource } from "@prisma/client";

const prisma = new PrismaClient();

export const DEV_USER_A_ID = "11111111-1111-4111-8111-111111111111";
export const DEV_USER_B_ID = "22222222-2222-4222-8222-222222222222";
export const DEV_USER_EMPTY_ID = "33333333-3333-4333-8333-333333333333";

async function main() {
  await prisma.deadline.deleteMany({
    where: { user_id: { in: [DEV_USER_A_ID, DEV_USER_B_ID, DEV_USER_EMPTY_ID] } },
  });
  await prisma.course.deleteMany({
    where: { user_id: { in: [DEV_USER_A_ID, DEV_USER_B_ID, DEV_USER_EMPTY_ID] } },
  });

  await prisma.user.upsert({
    where: { email: "tayyab.student@example.com" },
    update: {},
    create: { id: DEV_USER_A_ID, email: "tayyab.student@example.com" },
  });

  await prisma.user.upsert({
    where: { email: "other.student@example.com" },
    update: {},
    create: { id: DEV_USER_B_ID, email: "other.student@example.com" },
  });

  await prisma.user.upsert({
    where: { email: "empty.student@example.com" },
    update: {},
    create: { id: DEV_USER_EMPTY_ID, email: "empty.student@example.com" },
  });

  const seCourse = await prisma.course.create({
    data: {
      user_id: DEV_USER_A_ID,
      name: "Introduction to Software Engineering",
      classroom_id: "gc-course-se-101",
    },
  });

  const dbCourse = await prisma.course.create({
    data: {
      user_id: DEV_USER_A_ID,
      name: "Database Systems",
    },
  });

  const now = Date.now();
  const hour = 60 * 60 * 1000;

  await prisma.deadline.createMany({
    data: [
      {
        user_id: DEV_USER_A_ID,
        course_id: seCourse.id,
        title: "Final Project Vertical Slice Submission",
        due_at: new Date(now + 72 * hour),
        source: DeadlineSource.CLASSROOM,
        classroom_id: "gc-assign-001",
        completed: false,
      },
      {
        user_id: DEV_USER_A_ID,
        course_id: dbCourse.id,
        title: "Normalization Quiz Revision",
        due_at: new Date(now + 12 * hour),
        source: DeadlineSource.MANUAL,
        completed: false,
      },
      {
        user_id: DEV_USER_A_ID,
        course_id: seCourse.id,
        title: "Architecture ADR Review",
        due_at: new Date(now - 24 * hour),
        source: DeadlineSource.CLASSROOM,
        classroom_id: "gc-assign-000",
        completed: true,
        completed_at: new Date(now - 26 * hour),
      },
      {
        user_id: DEV_USER_A_ID,
        course_id: null,
        title: "Submit Scholarship Verification Form",
        due_at: new Date(now + 36 * hour),
        source: DeadlineSource.MANUAL,
        completed: false,
      },
      {
        user_id: DEV_USER_A_ID,
        course_id: seCourse.id,
        title: "Optional Reading: Clean Architecture",
        due_at: null,
        source: DeadlineSource.CLASSROOM,
        classroom_id: "gc-assign-nodate",
        completed: false,
      },
    ],
  });

  await prisma.deadline.create({
    data: {
      user_id: DEV_USER_B_ID,
      course_id: null,
      title: "SECRET USER B THESIS DRAFT",
      due_at: new Date(now + 6 * hour),
      source: DeadlineSource.MANUAL,
      completed: false,
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
