
import prisma from "../config/database";
import * as webpush from "web-push";

const CHECK_INTERVAL_MS = 60 * 1000;

let isRunning = false;

function configurePush() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error("VAPID environment variables are missing.");
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
}

async function deliverDueReminders() {
  if (isRunning) return;
  isRunning = true;

  try {
    configurePush();

    const now = new Date();

    const reminders = await prisma.reminder.findMany({
      where: {
        status: "PENDING",
        scheduled_at: { lte: now },
        deadline: {
          completed: false,
          due_at: { gt: now },
        },
      },
      take: 50,
      orderBy: { scheduled_at: "asc" },
    });

    for (const reminder of reminders) {
      try {
        const subscriptions = await prisma.pushSubscription.findMany({
          where: { userId: reminder.user_id },
        });

        if (subscriptions.length === 0) {
          console.log(`No push subscriptions for user ${reminder.user_id}`);
          continue;
        }

        const payload = JSON.stringify({
          title: "Upcoming deadline",
          body: "You have a deadline due in approximately 24 hours.",
          url: "/",
        });

        let delivered = false;

        for (const subscription of subscriptions) {
          try {
            await webpush.sendNotification(
              {
                endpoint: subscription.endpoint,
                keys: {
                  p256dh: subscription.p256dh,
                  auth: subscription.auth,
                },
              },
              payload
            );

            delivered = true;
          } catch (error: any) {
            console.error("Push delivery failed:", error);

            if (error.statusCode === 404 || error.statusCode === 410) {
              await prisma.pushSubscription.deleteMany({
                where: { id: subscription.id },
              });
            }
          }
        }

        if (delivered) {
          await prisma.reminder.updateMany({
            where: {
              id: reminder.id,
              status: "PENDING",
            },
            data: { status: "SENT" },
          });

          console.log(`Reminder delivered: ${reminder.id}`);
        }
      } catch (error) {
        console.error(`Reminder delivery failed for ${reminder.id}:`, error);
      }
    }
  } catch (error) {
    console.error("Reminder scheduler error:", error);
  } finally {
    isRunning = false;
  }
}

export function startReminderDeliveryScheduler() {
  void deliverDueReminders();

  setInterval(() => {
    void deliverDueReminders();
  }, CHECK_INTERVAL_MS);

  console.log("Push reminder scheduler started (every minute).");
}
