# مشروع الأوائل: تعليمات لـ Claude Code

## الحالة
- `public/index.html`: واجهة عربية RTL (رئيسية، مواد، مدرّسون، صفحة مادة، صفحة مدرّس). الوحدة الأخيرة فيها (`showAcc`, `startDb`) كُتبت لبيئة Claude Artifacts ولا تعمل خارجها: استبدلها بـ Firebase.
- `firestore.rules` و`storage.rules` و`functions/index.js` جاهزة. لا تُضعف القواعد، وأي كتابة حساسة تمرّ عبر الدوال.

## الأدوار
- طالب وولي أمر: تسجيل ذاتي بالبريد. معلّم: يُرقّى يدويًا (`users/{uid}.role = teacher`). مدير: وثيقة `admins/{uid}`.

## نموذج البيانات
- `courses/{id}` {teacherId, teacherName, title, description, stage: primary|prep|secondary, grade: 1..6 أو 1..3, subject, price, thumb, visibility: public|private|draft, order}. القوائم من `public/js/curriculum.js`.
- `courses/{id}/lessons/{lid}` {title, order, url (يوتيوب أو درايف فقط), kind, thumb, visibility}. التحويل لرابط التضمين من `public/js/media.js`. لا يوجد رفع فيديو.
- معنى الظهور: عام = يراه الجميع (للكورس: يظهر في الكتالوج، وللدرس: معاينة مجانية)، خاص = للطلاب المفعّلين فقط (الكورس الخاص غير مدرج في الكتالوج ويُفعَّل بالكود)، مسودة = للمعلّم فقط.
- استعلام الكتالوج يجب أن يحتوي `where('visibility','==','public')` وإلا ترفضه القواعد. حذف الكورس عبر الدالة `deleteCourse` فقط.
- `invites/{id}` {courseId, teacherId, studentName, studentCode, parentCode, studentUid, parentUid}: يُنشأ زوج الأكواد (طالب + ولي أمر) بدالة `createInvite`.
- `courses/{id}/students/{uid}` {name, phone, grade, inviteId, at}: بيانات تسجيل الطالب، تكتبها `redeemStudentCode`.
- `courses/{id}/students/{uid}/progress/{lessonId}` {title, at}: يكتبها الطالب عند إنهاء/فتح درس.
- `parents/{pid}/children/{studentUid}` {studentName, courseId}: تكتبها `redeemParentCode`.
- `teachers/{uid}` {name, bio, subjects, photoUrl, years}: بطاقة المعلّم العامة، والصورة في `teacherPhotos/{uid}/`.

- `teacherPrivate/{uid}` {whatsapp}: رقم واتساب المعلّم، خاص به ولا يقرؤه أحد غيره. يُدخَل في «تعديل بياناتي» وهو شرط قبل إنشاء أي كورس.
- `requests/{id}` {courseId, courseTitle, teacherId, studentUid, name, phone, grade, status: new|contacted|accepted|rejected, inviteId?}: تكتبها `requestCourse` فقط، والمعلّم يغيّر الحالة.

## طلب الكورس عبر واتساب
زر «اطلب الكورس» على بطاقة الكورس: (1) إن لم يكن الزائر مسجّلًا يفتح تسجيل/دخول الطالب أولًا. (2) نموذج الاسم والموبايل والصف معبّأ من `users/{uid}` مع جملة «ستُشارَك بياناتك مع المعلّم». (3) استدعاء `requestCourse` ثم فتح الرابط الراجع بـ `location.href = url` (وليس window.open بعد await لأن المتصفح يحجبها)، مع زر احتياطي «افتح واتساب». الرقم لا يظهر في الواجهة أبدًا، يأتي داخل الرابط فقط.
لوحة المعلّم: تبويب «الطلبات» (الاسم، الموبايل، الصف، الكورس، التاريخ، الحالة) وزر «إنشاء الكود» يستدعي `createInvite` مع `requestId`، ثم زر «أرسل الأكواد للطالب» يفتح `https://wa.me/<رقم الطالب>?text=...` برسالة فيها كود الطالب وكود ولي الأمر (حوّل رقم الطالب بنفس منطق `functions/phone.js`).

## المطلوب بالترتيب
1. فصل الواجهة إلى css/js بوحدات ES وتحميل Firebase modular من CDN، مع Auth بالبريد (دخول/تسجيل/خروج، واختيار نوع الحساب: طالب أو ولي أمر).
2. الطالب: شاشة إدخال الكود (`redeemStudentCode` مع الاسم والموبايل والصف)، ثم الدروس، وكتابة `progress` عند مشاهدة كل درس.
3. المعلّم: (أ) نموذج كورس: المرحلة ثم الصف (حسب المرحلة) ثم المادة (حسب المرحلة)، العنوان والوصف والسعر وصورة مصغّرة (Storage: `thumbs/{courseId}/course.jpg`) والظهور (عام/خاص/مسودة). ونموذج درس: العنوان ولصق رابط يوتيوب أو درايف (تحقق بـ parseLink وأظهر معاينة)، صورة مصغّرة (إن لم تُرفع فخذها من يوتيوب تلقائيًا)، الظهور، ترتيب بالأسهم، وزر حذف الدرس. وزر «حذف الكورس» يطلب تأكيدًا داخل الصفحة ثم يستدعي `deleteCourse`. (ب) زر «كود جديد لطالب» يستدعي `createInvite` ويعرض الكودين معًا مع زر نسخ ومشاركة. (ج) جدول طلاب الكورس: الاسم والموبايل والصف وتاريخ الانضمام وعدد المحاضرات المشاهدة من كل N (استخدم getCountFromServer على progress) مع قائمة الدروس المشاهدة. (د) «تعديل بياناتي»: رفع الصورة والاسم والنبذة والمواد وسنوات الخبرة إلى `teachers/{uid}`.
4. ولي الأمر: دخول، إدخال كود ولي الأمر (`redeemParentCode`)، ثم لوحة متابعة لكل ابن: الكورس والدروس المشاهدة وتواريخها.
5. استبدال المدرّسين والمواد الوهمية في الرئيسية بـ `teachers` و`courses` من Firestore، وبطاقة المدرّس تعرض صورته وبياناته.
6. لاحقًا: App Check، دفع إلكتروني، حماية أقوى للفيديو (روابط يوتيوب غير المدرجة وروابط درايف يمكن مشاركتها، وللحماية الحقيقية Bunny/Mux).

## ملاحظات
- لا مفاتيح سرية في الواجهة. إعداد الويب عام.
- الألوان من متغيرات CSS في `:root`، والاتجاه RTL.
