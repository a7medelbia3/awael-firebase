const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crypto = require("crypto");
const { toWa } = require("./phone");
admin.initializeApp();
const db = admin.firestore();

const CH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const gen = () => Array.from(crypto.randomBytes(10), b => CH[b % CH.length]).join("");
const norm = c => String(c || "").trim().toUpperCase();
const need = auth => { if (!auth) throw new HttpsError("unauthenticated", "سجّل الدخول أولًا"); };

// Simple brute-force guard: 10 attempts per hour per user.
async function throttle(uid, pre = "") {
  const r = db.doc("attempts/" + pre + uid), s = await r.get(), now = Date.now();
  let d = s.exists ? s.data() : { n: 0, t: now };
  if (now - d.t > 36e5) d = { n: 0, t: now };
  if (d.n >= 10) throw new HttpsError("resource-exhausted", "محاولات كثيرة، حاول بعد ساعة");
  d.n++; await r.set(d);
}

// Teacher: creates a PAIR of codes (student + parent) for one student.
exports.createInvite = onCall(async ({ auth, data }) => {
  need(auth);
  const c = await db.doc("courses/" + data.courseId).get();
  if (!c.exists || c.data().teacherId !== auth.uid) throw new HttpsError("permission-denied", "هذا ليس كورسك");
  const ref = db.collection("invites").doc();
  const inv = { courseId: c.id, teacherId: auth.uid, studentName: String(data.studentName || "").slice(0, 80),
    studentCode: gen(), parentCode: gen(), studentUid: null, parentUid: null, createdAt: Date.now() };
  await ref.set(inv);
  if (data.requestId) { // link the request this invite answers
    const rq = db.doc("requests/" + data.requestId), rs = await rq.get();
    if (rs.exists && rs.data().teacherId === auth.uid && rs.data().courseId === c.id) await rq.update({ status: "accepted", inviteId: ref.id });
  }
  return { id: ref.id, studentCode: inv.studentCode, parentCode: inv.parentCode };
});

// Student: redeems the student code and stores the registration data the teacher will see.
exports.redeemStudentCode = onCall(async ({ auth, data }) => {
  need(auth); await throttle(auth.uid);
  const q = await db.collection("invites").where("studentCode", "==", norm(data.code)).limit(1).get();
  if (q.empty) throw new HttpsError("not-found", "الكود غير صحيح");
  const ref = q.docs[0].ref, p = data.profile || {};
  return db.runTransaction(async t => {
    const i = (await t.get(ref)).data();
    if (i.studentUid && i.studentUid !== auth.uid) throw new HttpsError("already-exists", "الكود مستخدم");
    t.update(ref, { studentUid: auth.uid });
    t.set(db.doc(`courses/${i.courseId}/students/${auth.uid}`), {
      name: String(p.name || i.studentName).slice(0, 80), phone: String(p.phone || "").slice(0, 20),
      grade: String(p.grade || "").slice(0, 40), inviteId: ref.id, at: Date.now() });
    return { courseId: i.courseId };
  });
});

// Parent: redeems the parent code, which links the parent to that student.
exports.redeemParentCode = onCall(async ({ auth, data }) => {
  need(auth); await throttle(auth.uid);
  const q = await db.collection("invites").where("parentCode", "==", norm(data.code)).limit(1).get();
  if (q.empty) throw new HttpsError("not-found", "الكود غير صحيح");
  const ref = q.docs[0].ref, uref = db.doc("users/" + auth.uid);
  return db.runTransaction(async t => {
    const i = (await t.get(ref)).data(), u = await t.get(uref);
    if (!i.studentUid) throw new HttpsError("failed-precondition", "اطلب من ابنك تفعيل كوده أولًا");
    if (i.parentUid && i.parentUid !== auth.uid) throw new HttpsError("already-exists", "الكود مستخدم");
    if (u.exists && u.data().role !== "parent") throw new HttpsError("permission-denied", "هذا الحساب ليس حساب ولي أمر");
    t.update(ref, { parentUid: auth.uid });
    t.set(uref, { name: String(data.name || "").slice(0, 80), role: "parent" }, { merge: true });
    t.set(db.doc(`parents/${auth.uid}/children/${i.studentUid}`),
      { studentName: i.studentName, courseId: i.courseId, inviteId: ref.id, at: Date.now() });
    return { ok: true };
  });
});

// Teacher: deletes a course with its lessons, students, progress, invites and thumbnails.
exports.deleteCourse = onCall(async ({ auth, data }) => {
  need(auth);
  const ref = db.doc("courses/" + data.courseId), c = await ref.get();
  if (!c.exists || c.data().teacherId !== auth.uid) throw new HttpsError("permission-denied", "هذا ليس كورسك");
  const inv = await db.collection("invites").where("courseId", "==", c.id).get();
  await Promise.all(inv.docs.map(d => d.ref.delete()));
  await db.recursiveDelete(ref);
  try { await admin.storage().bucket().deleteFiles({ prefix: "thumbs/" + c.id + "/" }); } catch (e) {}
  return { ok: true };
});

const STG = { primary: "الابتدائي", prep: "الإعدادي", secondary: "الثانوي" };

// Student (signed in): asks a teacher for a course. Saves the request and returns a WhatsApp link
// to the teacher's number (kept private in teacherPrivate) with a prefilled message.
exports.requestCourse = onCall(async ({ auth, data }) => {
  need(auth); await throttle(auth.uid, "req-");
  const cs = await db.doc("courses/" + data.courseId).get();
  if (!cs.exists || cs.data().visibility === "draft") throw new HttpsError("not-found", "الكورس غير متاح");
  const c = cs.data(), pv = await db.doc("teacherPrivate/" + c.teacherId).get();
  const wa = pv.exists ? toWa(pv.data().whatsapp) : null;
  if (!wa) throw new HttpsError("failed-precondition", "المعلّم لم يضف رقم واتساب بعد");
  const name = String(data.name || "").trim().slice(0, 80), phone = String(data.phone || "").trim().slice(0, 20);
  const grade = String(data.grade || "").trim().slice(0, 40);
  if (!name || !toWa(phone)) throw new HttpsError("invalid-argument", "اكتب اسمك ورقم موبايل صحيحًا");
  const dup = await db.collection("requests").where("studentUid", "==", auth.uid)
    .where("courseId", "==", cs.id).where("status", "==", "new").limit(1).get();
  let id;
  if (!dup.empty) id = dup.docs[0].id;
  else {
    const r = db.collection("requests").doc();
    await r.set({ courseId: cs.id, courseTitle: c.title, teacherId: c.teacherId, studentUid: auth.uid,
      name, phone, grade, status: "new", at: Date.now() });
    id = r.id;
  }
  const text = `مرحبًا أستاذ ${c.teacherName}، أرغب في الاشتراك في كورس «${c.title}» (${c.subject} - ${STG[c.stage] || ""}).\nالاسم: ${name}\nالصف: ${grade}\nرقم الموبايل: ${phone}\nرقم الطلب: ${id.slice(0, 6)}`;
  return { url: `https://wa.me/${wa}?text=${encodeURIComponent(text)}`, requestId: id };
});
