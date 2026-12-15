# منصة الأوائل

منصة تعليمية: طلاب ومعلّمون وكورسات وأكواد تفعيل. الواجهة ثابتة (HTML) والخلفية Firebase.

## الإعداد
1. أنشئ مشروعًا في https://console.firebase.google.com
2. فعّل Authentication (Email/Password)، وFirestore، وStorage (للصور المصغّرة فقط)، وFunctions (كلها تتطلب خطة Blaze).
3. أضف تطبيق ويب وانسخ إعداداته إلى `public/js/firebase-config.js`.
4. عدّل `.firebaserc` بمعرّف مشروعك.
5. `cd functions && npm i && cd ..` ثم `npm i -g firebase-tools` ثم `firebase login` ثم `firebase deploy`.

## إضافة معلّم
المعلّم يسجّل كطالب، ثم من Console عدّل `users/{uid}.role` إلى `teacher`.
لإضافة مدير أنشئ وثيقة `admins/{uid}` من Console.

## النشر على جيت هاب
المجلد `public` يصلح لـ GitHub Pages، لكن الخلفية تبقى على Firebase. أضف نطاق الموقع في
Authentication > Settings > Authorized domains.

## أكواد الطالب وولي الأمر
المعلّم يضغط «كود جديد» فتنشئ الدالة `createInvite` كودين: واحد للطالب وواحد لولي أمره. ولي الأمر لا يستطيع الربط قبل أن يفعّل الطالب كوده.

## الدروس
الدرس رابط يوتيوب أو درايف (لا رفع فيديو). ملفات درايف يجب أن تُشارَك بصيغة «أي شخص لديه الرابط».
