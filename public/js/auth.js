// حسابات البريد: تسجيل دخول/تسجيل جديد/خروج + قراءة وثيقة المستخدم.
import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const AR = {
  "auth/email-already-in-use": "البريد مسجّل بالفعل، جرّب تسجيل الدخول",
  "auth/invalid-email": "البريد الإلكتروني غير صحيح",
  "auth/weak-password": "كلمة المرور قصيرة (٦ أحرف على الأقل)",
  "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة",
  "auth/wrong-password": "كلمة المرور غير صحيحة",
  "auth/user-not-found": "لا يوجد حساب بهذا البريد",
  "auth/too-many-requests": "محاولات كثيرة، حاول بعد قليل",
  "auth/network-request-failed": "تحقّق من اتصال الإنترنت",
  "permission-denied": "ليس لديك صلاحية لهذا الإجراء"
};
export const errText = e => AR[e && e.code] || e && e.message || "حدث خطأ، حاول مرة أخرى";

export const watchUser = cb => onAuthStateChanged(auth, cb);
export const signOutUser = () => signOut(auth);

export async function getProfile(uid) {
  const s = await getDoc(doc(db, "users", uid));
  return s.exists() ? s.data() : null;
}

export async function signUp({ email, password, name, role }) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await setDoc(doc(db, "users", cred.user.uid), { name: String(name).trim().slice(0, 80), role });
  return cred.user;
}

export async function signIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}
