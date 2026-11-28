import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import prisma from "./config/database";
import deadlineRoutes from "./routes/deadline.routes";
import courseRoutes from "./routes/course.routes";

const app = express();

app.use(cors());
app.use(express.json());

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

app.use("/api/deadlines", deadlineRoutes);
app.use("/api/courses", courseRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled API error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;
