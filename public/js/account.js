// مساحة الحساب: دخول/تسجيل جديد، ثم مساحة الطالب أو ولي الأمر.
import { auth } from "./firebase.js";
import { watchUser, getProfile, signIn, signUp, signOutUser, esc, errText } from "./auth.js";
import { myCourses, redeemStudentCode, markWatched } from "./student.js";
import { parseLink } from "./media.js";

const pg = document.getElementById("page");
const mn = document.getElementById("top");
const S = { started: false, user: null, profile: null, tab: "in", msg: "", courses: null, play: null };

export function showAccount() {
  mn.hidden = true; pg.hidden = false; scrollTo(0, 0);
  if (!S.started) { S.started = true; watchUser(onUser); }
  draw();
}

async function onUser(u) {
  S.user = u; S.profile = u ? await getProfile(u.uid).catch(() => null) : null;
  S.courses = null; S.play = null;
  draw();
}

const val = k => (document.querySelector('#page [data-k="' + k + '"]') || {}).value || "";
const head = () => '<p><a class="back" href="#top">← الرئيسية</a></p>';

function draw() {
  if (!S.user) { pg.innerHTML = head() + authView(); return; }
  const p = S.profile || {};
  if (p.role === "parent") { pg.innerHTML = head() + parentView(p); return; }
  pg.innerHTML = head() + studentShell(p);
  if (!S.courses) loadCourses();
  else paintCourses();
}

function authView() {
  const msg = S.msg ? '<div class="msg">' + esc(S.msg) + '</div>' : "";
  if (S.tab === "up") return msg + `<h2>حساب جديد</h2><div class="fm">
    <b>أنشئ حسابك</b>
    <input data-k="name" placeholder="الاسم">
    <input data-k="email" type="email" placeholder="البريد الإلكتروني" autocomplete="email">
    <input data-k="pass" type="password" placeholder="كلمة المرور (٦ أحرف على الأقل)" autocomplete="new-password">
    <div class="row"><span>نوع الحساب</span><span>
      <label><input type="radio" name="role" value="student" checked> طالب</label>
      <label><input type="radio" name="role" value="parent"> ولي أمر</label>
    </span></div>
    <button class="btn f" data-a="signup">إنشاء الحساب</button>
    <small>لديك حساب بالفعل؟ <a class="back" href="#" data-a="tab-in">سجّل الدخول</a></small>
  </div>`;
  return msg + `<h2>تسجيل الدخول</h2><div class="fm">
    <b>ادخل بحسابك</b>
    <input data-k="email" type="email" placeholder="البريد الإلكتروني" autocomplete="email">
    <input data-k="pass" type="password" placeholder="كلمة المرور" autocomplete="current-password">
    <button class="btn f" data-a="login">دخول</button>
    <small>ليس لديك حساب؟ <a class="back" href="#" data-a="tab-up">أنشئ حسابًا</a></small>
  </div>`;
}

function parentView(p) {
  return `<h2>حساب ولي أمر</h2><div class="fm">
    <b>أهلًا ${esc(p.name || "")}</b>
    <p class="sub" style="margin:0">متابعة الأبناء والدروس ستكون متاحة هنا قريبًا.</p>
    <button class="btn" data-a="out">تسجيل الخروج</button>
  </div>`;
}

function studentShell(p) {
  const msg = S.msg ? '<div class="msg">' + esc(S.msg) + '</div>' : "";
  const play = S.play ? playerView() : "";
  return msg + `<h2>حسابي</h2>
  <div class="fm"><div class="row"><b>${esc(p.name || "طالب")}</b><span>طالب <button class="btn mini" data-a="out">خروج</button></span></div></div>
  ${play}
  <div class="fm"><b>لديك كود من المعلّم؟</b>
    <input data-k="code" placeholder="كود الطالب">
    <input data-k="name" placeholder="الاسم" value="${esc(p.name || "")}">
    <input data-k="phone" placeholder="الموبايل" value="${esc(p.phone || "")}">
    <input data-k="grade" placeholder="الصف" value="${esc(p.grade || "")}">
    <button class="btn f" data-a="redeem">تفعيل الكود</button>
  </div>
  <h3>كورساتي</h3><div id="myc"><p class="sub">جارٍ التحميل…</p></div>`;
}

function playerView() {
  const c = (S.courses || []).find(x => x.id === S.play.courseId);
  const l = c && c.lessons.find(x => x.id === S.play.lessonId);
  if (!l) return "";
  const p = parseLink(l.url);
  return `<div class="fm"><div class="row"><b>${esc(l.title)}</b><button class="btn mini" data-a="close">إغلاق</button></div>
    ${p ? `<iframe src="${esc(p.embed)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:14px" allowfullscreen></iframe>`
        : `<p class="sub">رابط الدرس غير صالح.</p>`}</div>`;
}

function paintCourses() {
  const box = document.getElementById("myc");
  if (!box) return;
  if (!S.courses.length) { box.innerHTML = '<p class="sub">لا توجد كورسات مفعّلة بعد. فعّل كود المعلّم من الأعلى.</p>'; return; }
  box.innerHTML = S.courses.map(c => `<div class="fm"><b>${esc(c.course.title)}</b>
    <small>${esc(c.course.teacherName || "")} · ${esc(c.course.subject || "")}</small>
    ${c.lessons.map(l => `<button class="ls${c.done.has(l.id) ? " ok" : ""}" data-a="play" data-c="${c.id}" data-l="${l.id}"><span>▶ ${esc(l.title)}</span><small>${c.done.has(l.id) ? "" : "لم تُشاهد"}</small></button>`).join("") || '<small class="sub">لا توجد دروس بعد.</small>'}
  </div>`).join("");
}

async function loadCourses() {
  try { S.courses = await myCourses(S.user.uid); }
  catch (e) { S.msg = "تعذّر تحميل كورساتك: " + errText(e); S.courses = []; }
  if (S.profile && S.profile.role !== "parent") paintCourses();
}

pg.addEventListener("click", async e => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const a = b.dataset.a;
  if (a === "tab-in") { e.preventDefault(); S.tab = "in"; S.msg = ""; draw(); return; }
  if (a === "tab-up") { e.preventDefault(); S.tab = "up"; S.msg = ""; draw(); return; }
  b.disabled = true;
  try {
    S.msg = "";
    if (a === "login") { await signIn(val("email"), val("pass")); }
    else if (a === "signup") {
      const name = val("name").trim();
      const role = (document.querySelector('#page input[name="role"]:checked') || {}).value || "student";
      if (!name) throw new Error("اكتب اسمك");
      await signUp({ email: val("email"), password: val("pass"), name, role });
    }
    else if (a === "out") { await signOutUser(); S.tab = "in"; }
    else if (a === "redeem") {
      const code = val("code");
      const courseId = await redeemStudentCode(S.user.uid, code, { name: val("name"), phone: val("phone"), grade: val("grade") });
      S.msg = "تم تفعيل الكود، الكورس أصبح في قائمتك.";
      S.courses = null; await loadCourses();
    }
    else if (a === "play") {
      const c = S.courses.find(x => x.id === b.dataset.c);
      const l = c.lessons.find(x => x.id === b.dataset.l);
      S.play = { courseId: b.dataset.c, lessonId: b.dataset.l };
      await markWatched(S.user.uid, b.dataset.c, l).catch(() => {});
      c.done.add(l.id);
      draw();
    }
    else if (a === "close") { S.play = null; draw(); }
  } catch (err) {
    S.msg = errText(err);
    if (err && err.code === "permission-denied") S.msg = "ليس لديك صلاحية لهذا الإجراء";
  }
  b.disabled = false;
  if (a !== "play" && a !== "close") draw();
});
