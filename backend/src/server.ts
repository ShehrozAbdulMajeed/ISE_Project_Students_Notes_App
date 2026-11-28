
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import prisma from "./config/database";
import authRoutes from "./routes/auth.routes";
import cookieParser from "cookie-parser";
import folderRoutes from "./routes/folder.routes";
import deadlineRoutes from "./routes/deadline.routes";
import courseRoutes from "./routes/course.routes";
import fileRoutes from "./routes/file.routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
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

app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/deadlines", deadlineRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/files", fileRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
