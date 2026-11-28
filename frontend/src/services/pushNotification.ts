import { getToken, onMessage } from "firebase/messaging";
import { getFirebaseMessaging } from "../firebase";

const VAPID_PUBLIC_KEY =
  "BCUkOfLU-x2txXoGFfnWd8LW8qfNi0gfSlo3i-gEpDj5GdkE4ugyWCJc74_mBAkMMNIhcDl8rcSiF8HzV2EMzvQ";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

export async function enablePushNotifications(): Promise<string> {
  if (!("Notification" in window)) {
    throw new Error("This browser does not support notifications.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const messaging = await getFirebaseMessaging();

  if (!messaging) {
    throw new Error("Firebase messaging is not supported in this browser.");
  }

  const serviceWorkerRegistration = await navigator.serviceWorker.register(
    "/firebase-messaging-sw.js"
  );

  const token = await getToken(messaging, {
    vapidKey: VAPID_PUBLIC_KEY,
    serviceWorkerRegistration,
  });

  if (!token) {
    throw new Error("Firebase could not generate a device token.");
  }

  const response = await fetch(`${API_BASE_URL}/api/push-subscriptions`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    throw new Error("Could not register your device with the server.");
  }

  return token;
}

export async function listenForForegroundMessages(
  onNotification: (title: string, body: string) => void
): Promise<() => void> {
  const messaging = await getFirebaseMessaging();

  if (!messaging) {
    return () => {};
  }

  return onMessage(messaging, (payload) => {
    const title =
      payload.data?.title ||
      payload.notification?.title ||
      "Student Notes Reminder";

    const body =
      payload.data?.body ||
      payload.notification?.body ||
      "You have an upcoming deadline.";

    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.svg",
      });
    }

    onNotification(title, body);
  });
}