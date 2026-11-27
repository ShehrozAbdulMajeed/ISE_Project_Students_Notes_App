import prisma from "./config/database";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fileRoutes from "./routes/file.routes";
dotenv.config({ path: "../.env" });

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/files", fileRoutes);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Student Notes API is running!",
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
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