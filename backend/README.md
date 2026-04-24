# منصة التنمية الزراعية - Backend

## التشغيل

1) أنشئ ملف `.env` من `.env.example`

```bash
cp .env.example .env
```

2) تثبيت الحزم

```bash
npm install
```

3) إنشاء قاعدة البيانات + migration

```bash
npx prisma migrate dev
```

(اختياري) بيانات تجريبية

```bash
npm run db:seed
```

4) تشغيل السيرفر

```bash
npm run dev
```

سيرفر الـ API يعمل على:
- `http://localhost:4000`

## ملاحظات
- تسجيل الدخول يعتمد على JWT (Access) + Refresh Token (يُخزن هاش في قاعدة البيانات).
- لو المستخدم سجّل بإيميل يساوي `ADMIN_EMAIL` في `.env` سيتم تعيينه Admin تلقائياً.
