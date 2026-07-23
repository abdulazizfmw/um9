# ملطاخ (أم تسع) — Nine Men's Morris

تطبيق ويب للعبة التقليدية "ملطاخ" (أم تسع / Nine Men's Morris) بثلاث أوضاع: لعب محلي، ضد الذكاء الاصطناعي، وأونلاين مع صديق عبر كود غرفة.

## البنية

Monorepo بـ npm workspaces:

- `packages/engine` — منطق اللعبة الخام (لوح، قواعد، فحص الفوز) — بدون UI ولا شبكة.
- `packages/ai` — خصم الكمبيوتر (minimax + alpha-beta).
- `packages/client` — واجهة React + Vite (عربي RTL).
- `packages/server` — Express + Socket.IO، يخدم الواجهة المبنية ويستضيف غرف الأونلاين بالذاكرة (بدون قاعدة بيانات).

## التطوير محليًا

```bash
npm install

# تشغيل الواجهة (Vite dev server، يعمل بروكسي للسوكيت على المنفذ 3001)
npm run dev:client

# في تيرمنال ثاني: تشغيل السيرفر (لازم يشتغل عشان وضع الأونلاين يشتغل)
npm run dev:server

# تشغيل اختبارات محرك اللعبة
npm run test
```

افتح `http://localhost:5173`.

## البناء والتشغيل الإنتاجي (سيرفر واحد يخدم كل شي)

```bash
npm run build
npm start
```

يفتح على `http://localhost:3001` (أو المنفذ في `PORT`).

## النشر على Render.com (مجاني)

المشروع فيه `render.yaml` جاهز:

1. ارفع المشروع لـ GitHub.
2. في Render: **New → Blueprint** واختر الريبو — Render بيقرأ `render.yaml` تلقائيًا (build: `npm install && npm run build`, start: `npm start`).
3. بعد النشر بتحصل رابط عام تقدر تشاركه مع أي أحد.

**ملاحظة:** الفري تير عند Render ينام بعد ~15 دقيقة خمول، وياخذ 10-50 ثانية cold start عند أول طلب بعدها — طبيعي لمشروع هواية.

لا يوجد حسابات ولا قاعدة بيانات — غرف الأونلاين مؤقتة بالذاكرة وتختفي بعد انتهاء اللعبة أو الخمول.
