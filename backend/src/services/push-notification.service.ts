export interface PushNotificationData {
  title: string;
  body: string;
  deadlineId: string;
}

export class PushNotificationService {
  async sendToDevice(
    token: string,
    notification: PushNotificationData
  ): Promise<void> {
    // Load Firebase only when a notification actually needs to be sent.
    const { firebaseMessaging } = await import("../config/firebase.js");

    await firebaseMessaging.send({
      token,
      data: {
        title: notification.title,
        body: notification.body,
        deadlineId: notification.deadlineId,
      },
    });
  }
}