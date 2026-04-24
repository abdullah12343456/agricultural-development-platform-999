# منصة التنمية الزراعية - النسخة الديناميكية بلوحة تحكم

هذه النسخة أصبحت ليست Frontend فقط. يوجد داخل المشروع:

- `frontend/` واجهة الموقع العادي للمستخدمين.
- `backend/` API + Database SQLite + لوحة تحكم Admin من نفس الواجهة.
- المستخدم يقدر يسجل، ينشئ مبادرة، يضيف منتج زراعي، يكتب تعليق/تقييم.
- الأدمن يقدر يشوف المستخدمين والإيميلات، المبادرات، المنتجات، التعليقات، والإشعارات.

---

## بيانات دخول الأدمن الجاهزة

بعد تشغيل seed:

```text
Email: admin@agri.local
Password: admin123
```

لو عايز تغيرهم، عدّل ملف `backend/.env` قبل تشغيل seed.

---

## تشغيل المشروع محلياً بدون XAMPP

> المشروع الحالي Backend بتاعه Node.js + Prisma + SQLite، لذلك لا يحتاج Apache أو MySQL من XAMPP.

### 1) تشغيل الباك إند

افتح Terminal داخل فولدر `backend`:

```bash
cd backend
npm install
copy .env.example .env
npx prisma generate
npx prisma migrate dev
npm run db:seed
npm run dev
```

الباك إند هيشتغل على:

```text
http://localhost:4000
```

اختبار سريع:

```text
http://localhost:4000/health
```

لو ظهر `{ ok: true }` يبقى تمام.

---

### 2) تشغيل الفرونت إند

افتح Terminal ثاني داخل فولدر `frontend`:

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

الموقع العادي هيشتغل على:

```text
http://localhost:5173
```

لوحة تحكم الأدمن:

```text
http://localhost:5173/admin
```

لازم تسجل دخول بالأدمن أولاً من:

```text
http://localhost:5173/login
```

---

## تشغيله مع XAMPP

XAMPP مش مطلوب للـ Backend لأن المشروع Node.js، لكن ممكن تستخدم XAMPP فقط لو عايز تعرض نسخة Static من الفرونت.

### الطريقة العملية:

1. شغل الباك إند عادي من Node.js على `http://localhost:4000`.
2. اعمل Build للفرونت:

```bash
cd frontend
npm run build
```

3. خذ محتوى فولدر:

```text
frontend/dist
```

4. انسخه داخل:

```text
C:\xampp\htdocs\agri-platform
```

5. شغل Apache من XAMPP.
6. افتح:

```text
http://localhost/agri-platform
```

مهم: حتى مع XAMPP لازم الباك إند Node.js يكون شغال على `localhost:4000` عشان التسجيل والبيانات تشتغل.

---

## استخدام الموقع

### المستخدم العادي

1. يدخل الموقع.
2. يعمل Register.
3. يدخل Dashboard.
4. يضيف مبادرة أو منتج.
5. يقدر يعلق ويقيّم.

كل حاجة يعملها المستخدم تظهر في لوحة تحكم الأدمن.

---

## استخدام لوحة التحكم

ادخل:

```text
http://localhost:5173/admin
```

هتلاقي Tabs:

- نظرة عامة: أرقام عامة وآخر الإشعارات.
- المستخدمين: الاسم، الإيميل، الدور، الحالة، تعطيل/تفعيل.
- المبادرات: كل المبادرات ومن أنشأها وحالتها وتقييماتها.
- المنتجات: المنتجات الزراعية، صورها، الإنتاج السنوي، التصدير، تعديل/حذف.
- التعليقات والتقييمات: كل التعليقات على المبادرات والمنتجات مع إمكانية الحذف.

---

## الصور

الصور الجاهزة موجودة هنا:

```text
frontend/public/images
```

لو عايز تضيف صورة جديدة:

1. حط الصورة داخل `frontend/public/images`.
2. في خانة الصورة اكتب المسار بالشكل ده:

```text
/images/name-of-image.jpg
```

مثال:

```text
/images/agri-wheat.jpg
```

---

## ملاحظات مهمة للمناقشة

- GitHub Pages يعرض Frontend فقط.
- النظام الكامل يحتاج Backend شغال.
- لوحة التحكم والبيانات الديناميكية تعمل محلياً عند تشغيل backend وfrontend معاً.
- تقدر ترفع النظام كامل على سيرفر Node.js مثل Render / Railway / VPS.

