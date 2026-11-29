
import "dotenv/config";
import app from "./app";
import { startClassroomSyncScheduler } from "./services/classroom-sync.scheduler";


const PORT = process.env.PORT || 5000;

startClassroomSyncScheduler();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
