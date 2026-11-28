import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import {
  registerPushSubscription,
  deletePushSubscription,
} from "../controllers/push-subscription.controller";

const router = Router();

router.use(authenticate);

router.post("/", registerPushSubscription);
router.delete("/", deletePushSubscription);

export default router;