// Substitua pelos dados do seu projeto Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.6.1/firebase-app.js";
import { getFirestore, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBHnI1iE8JIVTGkqLf15oRhQB10Q_lQZlg",
  authDomain: "projeto-piloto-01-ac4aa.firebaseapp.com",
  projectId: "projeto-piloto-01-ac4aa",
  storageBucket: "projeto-piloto-01-ac4aa.firebasestorage.app",
  messagingSenderId: "84836758851",
  appId: "1:84836758851:web:324e46c9bd90b7bbe9abf6"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const timestamp = serverTimestamp;
