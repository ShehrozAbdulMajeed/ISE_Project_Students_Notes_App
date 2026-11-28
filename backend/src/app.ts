
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import prisma from "./config/database";

import authRoutes from "./routes/auth.routes";
import deadlineRoutes from "./routes/deadline.routes";
import courseRoutes from "./routes/course.routes";

import classroomRoutes from "./routes/classroom.routes";

const app = express();

app.use(cors());
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Student Notes API is running!",
  });
});

app.get("/api/db-test", async (_req, res) => {
  try {
    await prisma.$connect();
    const users = await prisma.user.findMany();

    res.status(200).json({
      success: true,
      message: "Database connection successful!",
      totalUsers: users.length,
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// Authentication
app.use("/api/auth", authRoutes);

// Deadlines and courses
app.use("/api/deadlines", deadlineRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/classroom", classroomRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled API error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
