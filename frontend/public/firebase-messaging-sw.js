importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCJpDyp9YJ7o6ykZ0bgCyV7KlNKsylDH9c",
  authDomain: "student-notes-app-1e23e.firebaseapp.com",
  projectId: "student-notes-app-1e23e",
  storageBucket: "student-notes-app-1e23e.firebasestorage.app",
  messagingSenderId: "252818149139",
  appId: "1:252818149139:web:3475eca3a8936ef53894e6",
  measurementId: "G-XD99XTXX73"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    payload.data?.title ||
    payload.notification?.title ||
    "Student Notes Reminder";

  const notificationOptions = {
    body:
      payload.data?.body ||
      payload.notification?.body ||
      "You have an upcoming deadline.",
    icon: "/favicon.svg",
    data: payload.data || {},
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});