// بيانات الطالب: تفعيل كود المعلّم، الكورسات المفعّلة، الدروس، وتسجيل المشاهدة.
import { db } from "./firebase.js";
import {
  doc, getDoc, getDocs, setDoc, collection, collectionGroup, query, where, orderBy, runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const norm = c => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

export async function myEnrollments(uid) {
  const s = await getDocs(query(collectionGroup(db, "students"), where("uid", "==", uid)));
  return s.docs.map(d => Object.assign({ courseId: d.ref.parent.parent.id }, d.data()));
}

export async function myCourses(uid) {
  const enr = await myEnrollments(uid);
  const out = [];
  for (const e of enr) {
    const c = await getDoc(doc(db, "courses", e.courseId));
    if (!c.exists()) continue;
    const ls = await getDocs(query(collection(db, "courses", e.courseId, "lessons"), orderBy("order")));
    const pr = await getDocs(collection(db, "courses", e.courseId, "students", uid, "progress"));
    out.push({
      id: e.courseId, course: c.data(),
      lessons: ls.docs.map(d => Object.assign({ id: d.id }, d.data())),
      done: new Set(pr.docs.map(d => d.id))
    });
  }
  return out;
}

// تفعيل كود الطالب: المعاملة تحدّث الـ invite وتنشئ وثيقة التسجيل في نفس الوقت،
// والقواعد تتحقق من الاثنين معًا (getAfter) فلا يمكن التسجيل بكود غير مفعّل.
export async function redeemStudentCode(uid, code, profile) {
  const id = norm(code);
  if (!id) throw new Error("اكتب كود الطالب");
  const invRef = doc(db, "invites", id);
  let courseId = null;
  await runTransaction(db, async tx => {
    const inv = await tx.get(invRef);
    if (!inv.exists()) throw new Error("الكود غير صحيح");
    const d = inv.data();
    if (d.studentUid && d.studentUid !== uid) throw new Error("هذا الكود مستخدم بالفعل");
    courseId = d.courseId;
    tx.update(invRef, { studentUid: uid });
    tx.set(doc(db, "courses", courseId, "students", uid), {
      uid,
      name: String(profile.name || d.studentName || "").trim().slice(0, 80),
      phone: String(profile.phone || "").trim().slice(0, 20),
      grade: String(profile.grade || "").trim().slice(0, 40),
      inviteId: id,
      at: Date.now()
    });
  });
  return courseId;
}

export async function markWatched(uid, courseId, lesson) {
  await setDoc(doc(db, "courses", courseId, "students", uid, "progress", lesson.id),
    { title: lesson.title, at: Date.now() });
}
