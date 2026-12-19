/* ========================================================
   DIGINDUK — FIREBASE CONFIG & SDK INITIALIZATION
   ======================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getDatabase, ref, push, set, update, remove, get, child, onValue, off
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

export const FB_CFG = {
  apiKey:"AIzaSyDSpFMOlLfh7ZTtqC8mDi3KOQ8pQEkbjc0",
  authDomain:"diginduk-fix.firebaseapp.com",
  databaseURL:"https://diginduk-fix-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:"diginduk-fix",
  storageBucket:"diginduk-fix.firebasestorage.app",
  messagingSenderId:"456194148636",
  appId:"1:456194148636:web:598562eadb51b8bd3a52d9"
};

export const fbApp = initializeApp(FB_CFG);
export const db    = getDatabase(fbApp);
export const dbRef = (path) => ref(db, path);
export const auth  = getAuth(fbApp);

export {
  initializeApp,
  getDatabase, ref, push, set, update, remove, get, child, onValue, off,
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
};
