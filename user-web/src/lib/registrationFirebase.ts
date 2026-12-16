// Logic and data helpers for registration Firebase.
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
import { firebaseApp } from "./firebase";

// Keep sensitive registration records in the default memory cache, never IndexedDB.
// Handles db for this feature.
export const db = getFirestore(firebaseApp);
// Handles storage for this feature.
export const storage = getStorage(firebaseApp);
// Handles functions for this feature.
export const functions = getFunctions(firebaseApp, "asia-southeast1");
