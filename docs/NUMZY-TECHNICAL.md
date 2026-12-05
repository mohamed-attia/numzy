# Numzy — الوثيقة التقنية

| البند | القيمة |
| --- | --- |
| المنتج | Numzy |
| الإصدار | 1.0 |
| التاريخ | 2026-12-05 |
| الحالة | مرجع معتمد للنسخة الأولى (MVP) |
| اللغة | النص للمراجعة بالعربي. المصطلحات وأسماء الملفات بالإنجليزي. |
| الوثيقة المرافقة | [NUMZY-BRD.md](./NUMZY-BRD.md) — المنتج، الرحلات، المتطلبات الوظيفية، والمحتوى. |

هذه الوثيقة هي مرجع البناء: المعمارية، نموذج البيانات، الخدمات، الاختبار، ومراحل التنفيذ. أي تنفيذ يلتزم بمتطلبات المنتج في وثيقة الـ BRD أولًا. لو قرار المنتج اتغير، وثيقة المنتج تتحدث ثم هذه الوثيقة ثم الكود.

## 1. غرض الوثيقة

الوثيقة بتحدد كيف تتنفّذ النسخة الأولى: فين تعيش البيانات، إزاي تتساب الطبقات، وإيه اللي لازم يتغطى باختبار قبل قبول مرحلة.

متطلبات السلوك (ماذا يفعل التطبيق) في وثيقة المنتج. هنا طريقة البناء فقط.

## 2. النصوص واللغة

كل النص اللي الطالب يشوفه إنجليزي، وفي ملف لغة واحد. إضافة العربية لاحقًا تبقى ملف لغة جديد، مش تعديل على كل شاشة.

```ts
export const en = {
  welcome: "Welcome to Numzy!",
  chooseGrade: "Choose Your Grade",
  startChallenge: "Start Today's Challenge",
  correctAnswer: "Great Job!",
  tryAgain: "Almost There! Try Again",
  achievements: "Your Achievements",
  learnFromMistakes: "Let's learn from mistakes!",
};
```

نصوص الواجهة من ملف اللغة فقط. أمثلة النصوص المعتمدة في قسم قرارات النسخة الأولى بوثيقة المنتج.

## 3. البيانات المحلية

كل القراءة والكتابة تمر من خدمة تخزين واحدة. المكونات لا تستدعي `localStorage` مباشرة.

- مفتاح تخزين واحد للتطبيق.
- `schemaVersion` يبدأ من 1.
- البيانات تتحقق عند القراءة.
- JSON تالف أو نسخة غير معروفة: التطبيق لا ينهار. يبدأ بحالة فاضية آمنة ويبلغ الطالب أن التقدم السابق تعذرت قراءته.
- لو التخزين غير متاح: الجلسة تشتغل في الذاكرة مع رسالة إن التقدم لن يبقى بعد إغلاق الصفحة.
- البيانات المسموحة: الاسم الأول، الصف، التقدم، التحدي، الإجابات، النقاط، الشارات. ممنوع أي بيانات حساسة.

شكل الحالة:

```ts
type GradeId =
  | "KG3"
  | "GRADE_1"
  | "GRADE_2"
  | "GRADE_3"
  | "GRADE_4"
  | "GRADE_5";

type SkillId =
  | "counting"
  | "comparison"
  | "addition"
  | "subtraction"
  | "multiplication"
  | "division"
  | "fractions"
  | "decimals";

type Difficulty = "easy" | "medium" | "hard";

interface NumzyState {
  schemaVersion: 1;
  student: {
    id: string;
    name: string;
    grade: GradeId;
    createdAt: string;
  } | null;
  progress: {
    totalPoints: number;
    completedChallenges: number;
    correctAnswers: number;
    wrongAnswers: number;
    skillStats: Record<SkillId, { correct: number; attempted: number }>;
    streak: { current: number; best: number; lastCompletedDate: string | null };
    achievements: string[];
  };
  dailyChallenge: {
    date: string;
    grade: GradeId;
    seed: string;
    questions: Question[];
    answers: Answer[];
    completed: boolean;
  } | null;
}

interface Question {
  id: string;
  grade: GradeId;
  skill: SkillId;
  difficulty: Difficulty;
  prompt: string;
  choices: [string, string, string, string];
  correctChoiceIndex: number;
  points: number;
  operation: string;
  operands: number[];
}

interface Answer {
  questionId: string;
  choiceIndex: number;
  correct: boolean;
  pointsAwarded: number;
  answeredAt: string;
}
```

`correctChoiceIndex` يتخزن مع السؤال لأن التحدي لازم يثبت بعد التوليد. اختبارات المولّد تثبت إن هذا الفهرس يطابق ناتج العملية قبل الحفظ.

## 4. المعمارية

React + TypeScript + Vite. المستودع الحالي قالب JavaScript. أول مرحلة بناء تنقل المشروع إلى TypeScript قبل ميزات المنتج.

طبقات:

| الطبقة | المسؤولية |
| --- | --- |
| Pages وComponents | العرض والتفاعل |
| Hooks | منطق React القابل لإعادة الاستخدام |
| Services | التوليد، التصحيح، التقدم، التخزين، التحدي، الشارات، الشرح |
| Data | المنهج، بنك القوالب، قواعد التكيف، تعريف الشارات، نصوص اللغة |

ميزة = مجلد. الوحدات المقترحة:

- `onboarding`
- `dashboard`
- `challenges`
- `questions`
- `learning-assistant`
- `profile`
- `achievements`
- `notifications`

خدمات إلزامية:

- `storageService`
- `questionGeneratorService`
- `scoringService`
- `progressService`
- `challengeService`
- `learningAssistantService`
- `achievementService`

مسار تسليم الإجابة:

1. المكوّن يمرر الاختيار.
2. `scoringService` يحكم ويحدد النقاط، ويتجاهل التسليم المكرر.
3. `progressService` يحدّث العدادات لو التسليم جديد.
4. `storageService` يحفظ.
5. الواجهة تعرض التشجيع أو لوحة التعلم.

قواعد التنفيذ:

- مكوّنات وظيفية صغيرة. منطق الحساب مش داخل JSX.
- TypeScript صارم، من غير `any`.
- Zustand ومكتبات الحالة الإضافية مؤجلة. الحالة المشتركة تمر من الخدمات وReact.
- الاعتماديات الجديدة تحتاج سبب ظاهر في الوثيقة أو في مرحلة البناء.
- نصوص الواجهة إنجليزي ومن ملف اللغة فقط.
- اختبارات وحدة على الخدمات، بمعزل عن الشاشات. الأداة المقترحة Vitest.
- بعد كل مرحلة بناء: تشغيل الاختبارات وبناء المشروع.
- ألوان الواجهة (Mint وYellow وPurple وPink) وقيمها في قسم الواجهة بوثيقة المنتج. الخلفية والنص والحياد تُشتق منها في ملف التصميم، مش كقيم مكررة داخل كل مكوّن.
- كل صف له ملف إعداد يحدد المهارات، مدى الأرقام لكل صعوبة، ونوع الشرح. الشاشات تقرأ هذا الملف ولا تحتوي جدول المنهج. جدول الصفوف في قسم المحتوى بوثيقة المنتج.

هيكل مجلدات مستهدف عند التنفيذ:

```text
src/
  app/
  features/
    onboarding/
    dashboard/
    challenges/
    questions/
    learning-assistant/
    profile/
    achievements/
    notifications/
  services/
  data/
    curriculum.ts
    questionBank.ts
    achievements.ts
    adaptiveRules.ts
  i18n/
    en.ts
  types/
```

## 5. مراحل البناء

كل مرحلة تُنفذ ثم تُختبر قبل التالية. لا يُطلب بناء المنتج كاملًا دفعة واحدة.

1. **الأساس ونظام التصميم**  
   TypeScript، الألوان، الخط، الأزرار، البطاقات، التخطيط، والاستجابة.
2. **التسجيل والبروفايل**  
   الاسم، الصف، الحفظ، وتخطي التسجيل في الزيارة التالية.
3. **محرك التحدي اليومي**  
   التوليد الحتمي، الصعوبة، النقاط، ومنع التكرار.
4. **مساعد التعلم**  
   شرح الخطأ وسؤال التدريب.
5. **اللوحة والتقدم**  
   النقاط، الدقة، والمهارات.
6. **التحفيز والصقل**  
   الشارات، السلسلة، الحركة، ومراجعة سيناريوهات القبول.

## 6. مخاطر التنفيذ

حالات الحافة من جهة الطالب ومعالجتها في قسم المخاطر بوثيقة المنتج. مخاطر التنفيذ:

- وضع منطق التصحيح داخل المكوّنات يصعّب الاختبار. الخدمات إلزامية من المرحلة 3.
- توليد سؤال جديد عند كل فتح يكسر ثبات اليوم. الحفظ يتم قبل أول عرض.
- شرح مكتوب يدويًا قد يخالف الأرقام. الشرح يُبنى من `operation` و`operands`.
- التكيف على الدقة العامة يخفي مهارة ضعيفة. الحساب لكل مهارة.

## 7. الاختبار

اختبارات الوحدة على الخدمات، من غير واجهة:

- المولّد: نفس البذرة نفس الأسئلة؛ الفهرس الصحيح يطابق العملية؛ الخيارات الأربعة فريدة.
- التصحيح: صح وخطأ، النقاط حسب الصعوبة، التسليم الثاني بلا أثر.
- التحدي: نفس التاريخ يعيد نفس السجل؛ تاريخ جديد ينشئ تحديًا؛ الإكمال لا يتكرر.
- السلسلة: أيام متتالية، نفس اليوم، فجوة، وأفضل سلسلة.
- الشارات: كل شرط مرة واحدة، بما فيها 10/10 و50 سؤالًا.
- التخزين: نسخة البيانات، JSON تالف، حقول ناقصة.
- المساعد: خطوات الشرح تستخدم أرقام السؤال؛ سؤال التدريب بلا نقاط وخارج العشرة.

اختبار الواجهة في كل مرحلة بناء يتم يدويًا على سيناريوهات معايير القبول في وثيقة المنتج، على عرض ضيق وعرض واسع.

## 8. استخدام الوثيقة في Cursor

وثيقة المنتج مع هذه الوثيقة مدخل أي مرحلة. أسلوب العمل:

| الوضع | الاستخدام |
| --- | --- |
| Ask | فهم الكود من غير تعديل |
| Plan | تحليل المرحلة وخطة الملفات قبل الكتابة |
| Agent | التنفيذ والاختبار بعد الموافقة على الخطة |

ابدأ المرحلة بخطة، راجعها، ثم نفّذها. لا تطلب المراحل الستة معًا.

قبل قبول مرحلة، راجع:

- منطق الحساب خارج مكوّنات العرض.
- ثبات تحدي اليوم بعد إعادة التحميل.
- اختلاف محتوى الصفوف.
- صحة الإجابة والشرح من الأرقام.
- وجود اختبار للخدمة المتأثرة.

قواعد مقترحة لملف `.cursor/rules` عند بدء البناء، وليست جزءًا من تنفيذ هذه الوثيقة:

```md
---
description: Numzy project development rules
alwaysApply: true
---

- Use React with TypeScript.
- Use functional components and custom hooks.
- Keep components small and reusable.
- Separate business logic from UI components.
- Use feature-based folder organization.
- Avoid unnecessary dependencies.
- Use strict TypeScript types; avoid any.
- Keep all user-facing text in English, in the i18n file.
- Persist MVP data through a dedicated LocalStorage service.
- Write tests for business logic.
- Do not change unrelated files.
- Run tests and build after significant changes.
- Follow Numzy's child-friendly design system and this BRD.
```

## 9. سجل التغيير

| الإصدار | التاريخ | التغيير |
| --- | --- | --- |
| 1.0 | 2026-12-05 | فُصلت من NUMZY-BRD.md كمرجع التنفيذ للنسخة الأولى. |
