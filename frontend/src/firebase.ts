import { initializeApp } from "firebase/app";
import { getMessaging, isSupported } from "firebase/messaging";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCJpDyp9YJ7o6ykZ0bgCyV7KlNKsylDH9c",
  authDomain: "student-notes-app-1e23e.firebaseapp.com",
  projectId: "student-notes-app-1e23e",
  storageBucket: "student-notes-app-1e23e.firebasestorage.app",
  messagingSenderId: "252818149139",
  appId: "1:252818149139:web:3475eca3a8936ef53894e6",
  measurementId: "G-XD99XTXX73"
};
const app = initializeApp(firebaseConfig);

export async function getFirebaseMessaging() {
  const supported = await isSupported();

  if (!supported) {
    return null;
  }

  return getMessaging(app);
}