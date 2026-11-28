
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import prisma from "./config/database";

import authRoutes from "./routes/auth.routes";
import fileRoutes from "./routes/file.routes";
import folderRoutes from "./routes/folder.routes";
import deadlineRoutes from "./routes/deadline.routes";
import courseRoutes from "./routes/course.routes";
import pushSubscriptionRoutes from "./routes/push-subscription.routes";

const app = express();

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/deadlines", deadlineRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/push-subscriptions", pushSubscriptionRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Student Notes API is running!",
  });
});

// Database connection test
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

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled API error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
