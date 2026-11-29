
import "dotenv/config";
import app from "./app";
import { startClassroomSyncScheduler } from "./services/classroom-sync.scheduler";
import { startTrashPurgeScheduler } from "./services/trash-purge.scheduler";
import { startReminderDeliveryScheduler } from "./services/reminder-delivery.scheduler";

const PORT = process.env.PORT || 5000;

startClassroomSyncScheduler();
startTrashPurgeScheduler();
startReminderDeliveryScheduler();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
