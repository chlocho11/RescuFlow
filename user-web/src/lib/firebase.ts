// Logic and data helpers for firebase.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAd-ca8ZLqPBaig4U-KDvkumUCCI_yItn4",
  authDomain: "rescuflow.firebaseapp.com",
  projectId: "rescuflow",
  storageBucket: "rescuflow.firebasestorage.app",
  messagingSenderId: "228422192839",
  appId: "1:228422192839:web:62625944277e5d2b6eb8e2",
};

// Handles firebase App for this feature.
export const firebaseApp = initializeApp(firebaseConfig);
// Handles auth for this feature.
export const auth = getAuth(firebaseApp);
