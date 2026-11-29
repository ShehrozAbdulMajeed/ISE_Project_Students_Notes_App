
import { Router } from "express";
import {
  getVapidPublicKeyController,
  subscribePushController,
  unsubscribePushController,
} from "../controllers/push.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

// Public key is not secret, so this endpoint does not require login.
router.get("/public-key", getVapidPublicKeyController);

// Subscription changes require an authenticated session.
router.use(authenticate);

router.post("/subscribe", subscribePushController);
router.delete("/subscribe", unsubscribePushController);

export default router;
