# sha3rawy PDF — release notes

## v164 — 2027-01-01 (التظليل بقى داخل النسخ الاحتياطي)

### What changed (for the user)
- **التظليل والتسطير والشطب — وأي ملاحظة مربوطة بعبارة — بقوا بيتحفظوا في النسخ الاحتياطي.**
  كانوا متخزنين تحت `ann:<id>`، وكل فلاتر النسخ الاحتياطي الثلاثة (نسخ المذاكرة، نسخ الملاحظات،
  النسخة الكاملة) كانت بتعدّيهم. يعني الطالب اللي مظلّل محاضراته يعمل نسخة، يستعيدها على تليفون
  جديد، يلاقي كل تظليل اختفى والتطبيق بيقول «تمت الاستعادة».
- اتضاف `ann:` في الفلاتر الخمسة: التلاتة بتاعة النسخ، والاتنين بتاعة التحقق وقت الاستعادة.

### Numbers
- كتبت مدخل `ann:<fileId>` بنفس شكل annotations.js (قائمة تظليل + تسطير، واحدة منهم بملاحظة)
  ومعاه `note:` و`ink:` و`marks:` و`page:` و`pref:` و`cards`.
- نسخة المذاكرة: الـJSON بقى فيه `ann:` بنفس القيمة حرف بحرف.
- نسخة الملاحظات: نفس الحاجة.
- النسخة الكاملة (ZIP 65,041 بايت) → استعادة على بروفايل نضيف: رجعت المحاضرة، ورجع `ann:`
  **مطابق حرف بحرف**، ورجع معاه `note:` و`ink:` و`marks:` و`page:` و`pref:` و`cards` — يعني
  الإضافة ما كسرتش ولا مفتاح من التانيين.
- نسخة المذاكرة (JSON) → استعادة على بروفايل فيه نفس المحاضرة: رجع `ann:` مطابق حرف بحرف.
  (لو المحاضرة نفسها مش موجودة على الجهاز، مفاتيح الملف بتتشال — ده سلوك التطبيق الأصلي،
  والبيانات أصلاً ملهاش معنى من غير الملف.)
- قياسات الشل بعد التغيير، زي ما هي بالظبط: الهيدر 54 بكسل، زرار المكتبة (10,7) 40×40 وقابل
  للدوس، `docY` = 0، و12 عملية زوم متتالية والصفحة ثابتة **5 / 300**، والرجوع للمكتبة شغال.
  صفر أخطاء كونسول.

### Not proven
- **القراءة بصوت عالي:** ما اتجربتش فعلياً. المتصفح اللي بختبر بيه من غير أي أصوات مثبتة،
  والتطبيق بيعمل الصح: بيقول «مفيش صوت عربي على الجهاز ده… مش هقرا العربي بصوت إنجليزي
  عشان ما يتنطقش غلط». الرسالة صح، بس التشغيل/الإيقاف/الاستكمال وتغيير الصفحة لسه محتاجين جهاز
  فيه أصوات.
- إنشاء تظليل من الشاشة نفسها في الاختبار الآلي: تحديد النص مش بيشتغل في المتصفح ده، فالتظليل
  اتكتب في التخزين بنفس شكل الكود بدل ما يتعمل بالإصبع.

### Files
- sha3rawy-4.0.html (182,448 بايت) — `ann:` في الفلاتر الخمسة، ومفيش أي تغيير تاني.
- ai-chat.js وfile-guard.js — زي v163 بالظبط.
- sha3rawy-sw.js — CACHE = v164.
- update-prompt.js — PAGE_VERSION = 164.

## v163 — 2026-12-31 (إصلاح عيبين في v162، من غير أي تغيير في الشكل)

### What changed (for the user)
- **«احفظ في ملاحظات المحاضرة» بقى بيحفظ فعلاً.** قبل كده الزرار كان بيتحول لـ«اتحفظ» ومش بيحفظ
  أي حاجة خالص. دلوقتي بيكتب الرد في ملاحظات نفس صفحة المحاضرة، وبيفتح صندوق الملاحظات على طول
  عشان تشوفه، ولو الحفظ فشل الزرار بيقول «مش قادر أحفظ» بدل ما يدّعي إنه حفظ.
- **إصلاح مكتبة كانت بتقف خالص على بعض الأجهزة الجديدة.** لو قاعدة البيانات المحلية اتولدت فاضية
  (من غير مخزن الملفات)، كل محاضرة بتحاول تضيفها كانت بتفشل للأبد برسالة إنجليزي، ومفيش طريقة
  تصلحها من جوه التطبيق. دلوقتي التطبيق بيتأكد من المخزن قبل أي حاجة، ولو لقاه ناقص بيعيد بناء
  القاعدة مرة واحدة وبيكمّل عادي.

### Numbers
- **إصلاح القاعدة:** صنعت الحالة المكسورة بنفسي (قاعدة `studypdf` نسخة 1 بمخزن صفر) → فتحت
  التطبيق → القاعدة بقت فيها مخزن `pdf` لوحدها، ورفعت محاضرة واتفتحت عادي. صفر أخطاء كونسول.
- **10 بروفايلات جديدة نضيفة:** كل واحد فيهم رفع محاضرة — **10 من 10 نجحوا**.
- **حفظ الملاحظة:** رد حقيقي من الموديل → «احفظ في ملاحظات المحاضرة» → الزرار بقى «اتحفظ في صفحة 1»،
  وصندوق الملاحظات بقى فيه النص، والمفتاح `note:<fileId>:<page>` اتكتب فعلاً.
- **قياسات الشل قبل/بعد السطر الواحد (نفس الهارنس، 390×844، كل الأصول الحقيقية):**
  - ارتفاع الهيدر 54 بكسل قبل وبعد، و`top` صفر.
  - زرار «المكتبة»: نفس الصندوق (10,7) 40×40، و`elementFromPoint` على مركزه بيرجّع الزرار نفسه
    قبل وبعد — يعني قابل للدوس.
  - `docY` = 0 قبل وبعد.
  - 12 عملية زوم متتالية (＋/− بالتبادل) والصفحة ثابتة **5 / 300** في الـ12 قبل وبعد، وبعد `Fit`
    كمان 5 / 300.
  - الرجوع للمكتبة: بيخرج من القراءة، والمكتبة بتظهر، والملف موجود — قبل وبعد.
  - صفر أخطاء كونسول في الحالتين.
- **رحلة الملاحظة كاملة:** رد حقيقي → «احفظ في ملاحظات المحاضرة» → الزرار «اتحفظ في صفحة 1» →
  قفل التطبيق بالكامل → فتحه من جديد → فتح نفس المحاضرة من المكتبة → صندوق الملاحظات فيه الرد.
  (كان فيه عيب تاني في الأول: كنت بخزّن النص خام، والتطبيق بيقرا بـ`JSON.parse`، فكان بيرجع فاضي —
  اتصلح وبقى التخزين JSON زي باقي الملاحظات.)

### Known, not fixed yet
- **صندوق الملاحظات في وضع القراءة المتصلة (الوضع الافتراضي):** اتصلح بسطر واحد في الشل —
  `render()` كان بيرجع بدري قبل ما يحدّث الصندوق، فبقى بيقرا الملاحظة قبل الرجوع. ده التغيير
  الوحيد في الشل، والقياسات زي ما هي (تحت).
- **الجملة المقتبسة من بعض ملفات PDF بتطلع حروفها مش متوصلة.** مش متأكد إنها عامة — محتاجة ملف
  محاضرة حقيقي من الطالب للتأكيد. مش هتلمسها دلوقتي.

### Files
- ai-chat.js (21,576 بايت) — حفظ الملاحظة الحقيقي + تعبئة صندوق الملاحظات.
- file-guard.js (4,739 بايت) — فحص/إصلاح قاعدة البيانات قبل تحميل أي موديول.
- sha3rawy-sw.js — CACHE = v163.
- update-prompt.js — PAGE_VERSION = 163.
- sha3rawy-4.0.html — سطر واحد بس: قراءة ملاحظة الصفحة في مسار القراءة المتصلة.

## v162 — 2026-12-31 (sha3rawy AI — زرار شات جوه التطبيق، لسه مش منشور)

### What changed (for the user)
- زرار **sha3rawy AI** جنب «＋ PDF» في المكتبة بيفتح شات جوه التطبيق: تسأل سؤال حر، أو
  «اشرح الصفحة دي» / «لخّص المحاضرة» / «ترجم الفقرة» / «امتحنّي في الصفحة».
- الرد **من المحاضرة اللي فاتحة بس**، ولازم يقتبس الجملة ويقول صفحة كام.
- **حارس حتمي قبل أي نداء للموديل:** كلمات السؤال بتتقارن بنص المحاضرة (بنفس تطبيع البحث العربي
  ه/ة، أ/ا، ى/ي). لو الكلمة مش في المحاضرة → «مش موجودة في المحاضرة» من غير أي طلب للسيرفر.
  ولو السؤال عن مصطلح بلغة مختلفة عن المحاضرة → «مش قادر أتأكد إن الكلمة دي في المحاضرة».
- لغة الرد = لغة السؤال: عربي مصري افتراضياً، وإنجليزي لو طلب.
- الشات بيتخزن على الجهاز بس (localStorage) — مفيش أي رفع للسيرفر ومحدش بيشوف كلام حد.
- مفيش مفتاح في المتصفح: كل النداءات بتروح لوسيط Apps Script (المفتاح في Script Properties).

### Numbers
- التحميل: الشل بيبوت في 366 مللي، و`ai-chat.js` بيتحمّل آخر حاجة في سلسلة الموديولات
  (مش بيأخّر القارئ). فتح ملف: 197 مللي. الهيدر 54 بكسل زي ما هو. صفر أخطاء كونسول.
- **الموديل: `gemini-3.5-flash-lite`** (مجاني، من غير حساب دفع). جرّبنا قبله Gemma 4:
  كان بيخطّط بصوت عالي وبيردّد التعليمات ويقطع الرد، فاتشال. اسم الموديل في ثابت واحد
  في العميل وفي الوسيط.
- **البرومبت v3:** الرد سطرين أو تلاتة، وبعدهم جملة واحدة مقتبسة من المحاضرة بين «» وبعدها
  رقم الصفحة. مفيش تفكير ومفيش إعادة للقواعد. `systemInstruction` + `maxOutputTokens: 900`
  + `stopSequences`.
- **6 سيناريوهات جوه التطبيق على الوسيط الحقيقي** (مش وهمي):
  - «اشرح الصفحة دي» → 2,562 مللي، رد عربي + جملة مقتبسة + (صفحة 1)، طلب واحد للسيرفر.
  - «explain this page in English» → 2,276 مللي، رد إنجليزي، طلب واحد.
  - «إيه هو التهاب الزائدة» (كلمة مش في المحاضرة) → 256 مللي، «مش موجودة في المحاضرة»، **صفر طلبات**.
  - إعادة تحميل الصفحة → الشات رجع زي ما هو (6 رسائل محفوظة في localStorage).
  - مفيش نت → 258 مللي، «المساعد محتاج نت عشان يشتغل. المحاضرات شغالة عادي أوفلاين.»، صفر طلبات.
  - الحصة خلصت → «خلصت حصة النهارده — جرّب تاني بكرة الصبح.» (الحالة دي اتجرّبت باستجابة
    وسيط وهمي بترجّع `{error:'quota'}`، لأن استهلاك حصة اليوم كلها على الحقيقي مش مستاهل.)
- **حالة التحميل:** «بيفكر…» بتظهر فوراً مع تعطيل زرار الإرسال، وبتفضل لحد الرد. مفيش أي
  timeout في الكود (الـfetch من غير `AbortController`)، فأطول رد مش بيتقطع. أطول رد شفناه
  في جولة سابقة كان 23.9 ثانية (بداية باردة للوسيط) ووصل كامل.
- استهلاك الحصة الحقيقي في الاختبار: 4 طلبات بس للموديل.

### Files
- ai-chat.js (جديد، 18,984 بايت) — الموديول.
- file-guard.js — سطر واحد مضاف: `.then(() => load('ai-chat.js'))` في آخر السلسلة.
- sha3rawy-sw.js — `./ai-chat.js` في الـprecache + CACHE = v162.
- update-prompt.js — PAGE_VERSION = 162.
- الشل ما اتلمسش خالص (نفس بايتات v161).

## v161 — 2026-12-27 (لم يُنشر: زوم المتصفح — إعداد، وقياس، وتجربتين اترفضوا)

### What changed (for the user)
- سطر واحد: `body.reading{touch-action:pan-x pan-y}` — قارئ الـPDF ما بقاش يسمح للمتصفح يعمل زوم
  للشاشة كلها فوق القارئ، فالزوم اللي بيشتغل هو زوم التطبيق بس (اللي بيثبّت الصفحة ومكانك).
  المكتبة وباقي الشاشات سايبين فيها زوم المتصفح زي ما هو (مش بنلمس إمكانية الوصول برة القارئ).

### Numbers
- زوم المتصفح (visualViewport.scale = 2): الجزء اللي المستخدم شايفه بيبقى 98×211 بكسل من 390×844،
  والأشرطة اللي تحت (شريط الصفحة وشريط الحبر) بتطلع برة الجزء ده — اتقاس `barIn = false`.
  الهيدر بيفضل في مكانه (10,6) بس ده لأن الزوم بيبدأ من أعلى الشمال في الاختبار.
- التطبيق بعد السطر الجديد: 12 زوم على 3 إعدادات (موبايل+ممسوح، موبايل+نصي، تابلت+ممسوح):
  الصفحة 5 → 5، زرار الرجوع ظاهر (y=6/7)، p95 للفريم 17 مللي، والرجوع بيفتح المكتبة.
- الشاشة والاتجاه: تدوير لـ844×390 ورجوع: الصفحة 5. تصغير الارتفاع (كيبورد) لـ430: الصفحة 5.
  بحث / ملخص / فتح وقفل شيت الأدوات: الصفحة 5 في كلهم.

### تجربتان اترفضوا بعد القياس (مش في الباتش)
- v161-exp: `body.reading{overflow:hidden}` + تحريك الهيدر بالـvisual viewport → زرار الرجوع راح
  لـ top = −144 و left = 302 (برة الشاشة). اترفض.
- v162-exp: تثبيت الهيدر والأشرطة جوّه الـvisual viewport → نفس النتيجة: backIn = false عند scale 2.
- الاتنين اتقاسوا أسوأ من v160 واترجعوا، ومش منشورين.

## v160 — 2026-12-27 (الزوم ما بقاش يطلّع زرار الرجوع برة الشاشة، والزوم بقى أنعم)

### What changed (for the user)
- **زرار «المكتبة» كان بيختفي بعد الزوم.** السبب: التطبيق كان بيحرّك الصفحة بـ `scrollIntoView`،
  وده بيحرّك الصفحة (الـdocument) نفسها كمان، فالهيدر كله كان بيطلع فوق الشاشة بـ 87 بكسل
  ومش بيرجع. بقى الهيدر ثابت فوق (`position:sticky`) والانتقال بين الصفحات بيحرّك منطقة العرض بس،
  فزرار الرجوع موجود في مكانه دايماً — واتأكدت إنه بيفتح المكتبة فعلاً بعد الزوم.
- **الزوم ما بقاش يغيّر الصفحة.** بعد أي زوم التطبيق بيثبّت رقم الصفحة على اللي انت واقف عليها،
  وبيقفل تحديث الرقم من السكرول لمدة 0.7 ثانية، وحساب مكان الصفحة بقى بإحداثيات حقيقية
  (`getBoundingClientRect`) بدل `offsetTop`. النتيجة في القياس: 12 زوم (تكبير/تصغير × ملف ممسوح
  وملف نصي × موبايل وتابلت) والصفحة فضلت **5** في كل مرة، والصفحة اللي في نص الشاشة فضلت **5** كمان.
- **اللاج:** وقت الزوم بالإصبعين كان التطبيق بيكبّر شجرة الصفحات كلها (transform على حاوية فيها
  120–300 صفحة)، ولما الصفحة لسه ما اترسمتش كان بيحصل لاج واضح. بقى بيكبّر صورة من اللي على
  الشاشة (ghost) في كل الأحوال، والصورة دي تفضل ظاهرة لحد ما الصفحة الجديدة ترسم — بدل شاشة فاضية.
  النتيجة: p95 للفريم 17 مللي (60 إطار/ثانية) في كل الـ12 قياس، وأطول فريم واحد 17–83 مللي
  (قبل التعديل كان فيه فريمات 50–100 مللي).
- **الصفحة ما بقتش تفضل فاضية بعد الزوم:** الصورة المؤقتة (snapshot) بتفضل على الشاشة لحد ما
  الصفحة الجديدة ترسم فعلاً (أو 6 ثواني كحد أقصى) بدل ما تتشال فوراً وتسيب مكان فاضي.
- **منع زوم المتصفح نفسه** على منطقة القراءة (`touch-action: pan-x pan-y`) عشان ما يحصلش زومين
  في نفس الوقت (زوم المتصفح + زوم التطبيق) — ده الاحتمال الأقوى إنه كان بيعمل اللاج والقفز على
  التليفون، بس ده لسه محتاج تأكيد على جهاز حقيقي.

### Numbers (phone 390×844 and tablet 800×1280, real touch events via CDP)
- قبل: بعد الانتقال لصفحة 5، الهيدر على y = −87 (برة الشاشة)، و`window.scrollY` = 93 — وفضل كده
  بعد كل زوم.
- بعد: الهيدر على y = 6 (موبايل) / 7 (تابلت)، و`window.scrollY` = 0، وزرار الرجوع بيفتح المكتبة.
- الصفحة: 5 → 5 بعد تكبيرين وتصغيرين في كل الحالات (12 قياس).
- الأداء: p95 = 17 مللي في 12 زوم، وأطول فريم 17–83 مللي.

### Honest note
مش قادر أعيد إنتاج قفزة «5 → 6 → 7» في المتصفح اللي بختبر بيه: جرّبت 12 زوم على ملف ممسوح
(scan120) وملف نصي (lecture300) على مقاس موبايل وتابلت، والصفحة ما اتغيرتش ولا مرة. اللي
اتصلح بالقياس هو اختفاء زرار الرجوع (اتعاد إنتاجه وتأكد إصلاحه) واللاج (اتقاس قبل/بعد).
قفل الصفحة بعد الزوم بيغطي أي مسار كان بيغيّر الرقم، لكن لو لسه بيحصل على تليفونه، محتاج أعرف
نوع الزوم اللي بيعمله (بإصبعين جوّه الصفحة؟ ولا التليفون بيعمل زوم للشاشة كلها؟).

## v159 — 2026-12-27 (القاموس بقى يعرف مصطلحات الكلية والضغط اللي في محاضراتك)

### What changed (for the user)
- قاموس التطبيق كان بيدور على كلمة زي **clearance** أو **aldosterone** أو **creatinine** ويقول
  «لا يوجد مطابق»، مع إنها مصطلحات أساسية في محاضرات الفسيولوجي (واحدة من المحاضرات نفسها
  عنوانها «Renal clearance»). ضفت 15 مصطلح كلوي/دوري للقاموس المحلي، فالنتيجة بقت تطلع.
- مفيش أي تغيير في الشكل: نفس الشيت، نفس البحث، نفس الأزرار. بس البيانات بقت أوسع.

### Numbers (measured on the live v158 build vs v159)
- `clearance`: v158 → «لا يوجد مطابق لـ clearance» / v159 → «التصفية الكلوية clearance».
- `aldosterone` و`creatinine`: نفس الحكاية، بقوا بيلاقوا نتيجة.
- الاختبار (Quiz) والملخص ما اتغيروش: 5 أسئلة / 20 اختيار قبل وبعد، والملخص الاستخراجي شغال.
- الفرق في الشل: سطرين بس (798 سطر قبل وبعد)، +1,567 بايت (179,260 → 180,827).

### Notes
- القاموس محلي بالكامل (850+ مصطلح) وبيشتغل بدون إنترنت. الترجمة لوحدها محتاجة إنترنت
  وبتسأل موافقة أول مرة (زي ما هي).

## v158 — 2026-12-26 (الاستعادة بقت تقول «تمت» جوّه التطبيق + تصحيح: شيت «مادة» موجود)

### What changed (for the user)
- بعد ما تستعيد نسخة احتياطية، التطبيق بقى يقولك «تمت الاستعادة» في تنبيه جوّه التطبيق.
  قبل كده الرسالة كانت نافذة متصفح (alert) واللي مش بتظهر خالص في التطبيق المثبّت، فمكنتش
  تعرف إذا الاستعادة نجحت ولا لأ. نفس الحكاية في رسائل فشل الاستعادة وإنشاء النسخة.

### تصحيح مهم (من جولة v157)
- في v157 قلت إن زرار «مادة» لسه بيستخدم prompt() بتاع المتصفح. ده غلط: `folders.js` بيستبدل
  الزرار بشيت جوّه التطبيق (`#sjList` + `#sjNew input` + «أضف» + «إغلاق»)، والكود القديم في
  الـshell مش بيتنفّذ أصلًا. اتأكدت بالتجربة: الشيت بيفتح، كتبت «فسيولوجي» وضغطت «أضف»،
  فالكارت بقى «فسيولوجي · 0.3 ميجا · صفحة 1» وظهر «فسيولوجي 1» في شريط المواد. مفيش أي تغيير
  اتعمل على الشيت.

### Fix (3 رسائل فقط، في sha3rawy-4.0.html)
- `alert('تمت الاستعادة')` -> `dToast('تمت الاستعادة',4000)` في استعادة ZIP وفي استعادة
  الملاحظات، و`alert(e.message)` -> `dToast('تعذر الاستعادة: …',7000)`، ونفس الحكاية في فشل
  إنشاء النسخة. الرسائل بقت تظهر في التطبيق المثبّت.

### Verified (full chain, disposable profiles, 390x844)
- التظليل: وضع التظليل + سحبة -> مفتاح `ink:` فيه `"mode":"highlight"` و`color":"#ffe066"`.
- الكروت: 3 كلمات (nephron, GFR, creatinine) -> `cards` فيها الثلاثة -> «المراجعة» ->
  «عرفت» ×3 -> «عرفت 3 من 3 · كلهم تمام» و`srs` فيه الثلاثة بـ iv:2 وتواريخ استحقاق.
- النسخة الاحتياطية: ZIP (304,456 B) -> بروفايل جديد -> استعادة في 2,002 مللي: الملف رجع،
  `cards` رجعت الثلاثة، ومفتاح `ink` (التظليل) رجع، والملاحظة ومكان الصفحة زي ما هما.
- التنبيه: بقى toast «تمت الاستعادة» ظاهر، ومفيش أي نافذة متصفح (dialogs: []).

## v157 — 2026-12-26 (النسخة الاحتياطية بقت تحفظ النجمة والمادة)

### What changed (for the user)
- لما تعمل نسخة احتياطية كاملة وتستعيدها على جهاز تاني، نجمة «المفضلة» وتصنيف المادة
  بيمشوا مع الملف. قبل كده الملف كان بيرجع بس، والنجمة والمادة بيضيعوا.

### What was wrong (measured, full round trip)
- Export wrote `manifest.pdf.push({id,name,path,type})` and restore wrote
  `store(...put({id:f.id,name:f.name,data}))`, so the record's `fav` and `folder` fields were
  dropped on both sides. Verified: profile A with a starred file exported a ZIP (304,467 B);
  restoring it into a fresh profile brought the lecture, the note, the ink and page 40 back,
  but the star came back as ☆ instead of ★.

### Fix (2 lines in sha3rawy-4.0.html)
1. Export: the manifest entry now also carries `fav` and `folder`.
2. Restore: it reads the existing record first and writes `{...old, id, name, data, fav, folder}`,
   so a restore onto a device that already has the file keeps its `pages`, `thumb` and `last`,
   and the backup's `fav`/`folder` win. Old backups (no fav/folder in the manifest) still
   restore; the existing record's values are kept.

### Verified
- Same round trip after the fix: profile A starred file -> ZIP (304,002 B) -> fresh profile B:
  1 lecture, star ★ (was ☆), note key 1, ink key 1, page 40, meta «PDF · 0.3 ميجا · صفحة 40».

### Also checked this round (chain steps 1 and 4)
- Photos -> PDF -> OCR: one photo -> «صور-2026-12-26.pdf» in 3.5 s with a real Arabic text
  layer (154 chars extracted: «السابعة: وظائف الكلى …»).
- Arabic search on that OCR'd PDF: «الكلى» -> «لاقيته في صفحة 1» with a highlight;
  «وظائف» -> found. On a per-glyph Arabic PDF (wkhtmltopdf) «الجهاز» is found (12 highlights);
  words that are not in the document («الكبد», «الدم») correctly report «مفيش نتايج».
- Note: my first Arabic-search run looked like a failure because Arabic search reports in the
  status line (#status) while Latin search reports in the results bar (#faBar). Not a bug.

### Found but NOT fixed (needs your OK — it is a UI addition)
- The «مادة» (subject) action still calls the native `prompt()`, which does not appear in the
  installed app at all (same problem `confirm()`/`alert()` had before they were replaced). So
  on the installed app the subject cannot be set; in my browser test the prompt never returned
  a value either. Fixing it means a small in-app input sheet, which is a visual change.

### Not done this round
- Chain steps 2 and 3 (highlight, review cards) were not exercised end to end; pen and notes
  were verified in earlier rounds and again here (ink key and note key present in the backup).

## v156 — 2026-12-26 (شارة النسخة مابقتش تغطي شريط الصفحات + شريط «قراءة متصلة» بيختفي)

### What changed (for the user)
- شارة النسخة (v156) وشريط «فيه تحديث جاهز» بقوا يقعدوا فوق أي شريط سفلي — مش فوق زرار
  ولا رقم صفحة — على التليفون والتابلت، في المكتبة وفي القراءة.
- شريط «قراءة متصلة» كان بيفضل فوق النص طول الجلسة؛ بقى يختفي لوحده بعد ٤ ثواني ويرجع مع أي
  رسالة جديدة (حفظ، خطأ، بحث).

### What was wrong (measured)
- `#upChip` was `position:fixed; bottom:84px`. In the reader on a 844-tall phone the pager bar
  occupies y 700-752, so the chip (y 730-760) sat inside it and covered its right end; same
  overlap on the tablet. The chip never re-measured when the reader's bars appeared, and the
  update bar (`#upBar`) had the same fixed 84px offset.
- The status pill is a fixed overlay on the page and was never hidden, so «قراءة متصلة» stayed
  on top of the text for the whole session.

### Fix
- `update-prompt.js`: a `lift()` that measures the top edge of any visible bottom bar
  (`.bar` / `nav` / `#pager`, height under 260px, in the lower half of the screen) and puts the
  chip and the update bar 6px above it (never below the old 84px). It re-runs on resize, on any
  `body` class change (entering/leaving the reader) and once 600 ms after start.
- `sha3rawy-4.0.html`: a MutationObserver on `#status` — any new message shows the pill, and
  the idle «قراءة متصلة» message fades it out after 4 s (opacity only, no layout change).

### Measured (before -> after, same script)
- Phone 390x844, reader: chip y 730-760 inside the pager bar (y 700-752) -> chip bottom 150px,
  0 intersections with any bar, 0 with any button.
- Tablet 1280x800, reader: 84px (inside the pager) -> 150px, 0/0.
- Tablet portrait 800x1280, reader: 84px -> 150px, 0/0.
- Library (phone and tablet): unchanged at 84px, 0/0.
- Update bar (forced with a fake v199 worker): lifted to 150px, 0 intersections with the app's
  bars; the only thing it overlaps is its own «تحديث» button.
- Status pill: opacity 1 at 1 s -> 0 at 5 s and 8 s; a new message brings it back to 1.

### Caveats
- The new offset is measured at runtime; if a future bar is taller than 260px the chip falls
  back to the old 84px.
- No control changed size or look: only the chip's and the update bar's vertical position.

## v155 — 2026-12-25 (التابلت: مكان القراءة بيفضل زي ما هو لما تدوّر الجهاز)

### What changed (for the user)
- على التابلت (وعلى أي جهاز)، لو دوّرت الشاشة بالعرض أو بالطول وانت في نص صفحة،
  بتفضل في نفس المكان جوّه الصفحة. قبل كده كانت بترجعك لأول الصفحة، فتخسر شاشة كاملة
  من مكانك.

### What was wrong
- The app re-anchors to the page top on resize (measured: rotating 800x1280 -> 1280x800
  moved the scroll from 44,763 to 70,734, i.e. the top of page 40; the in-page offset went
  from 586 px to 66 px). Nothing kept the fractional position inside the page.

### Fix (one addition in sha3rawy-4.0.html)
- A resize handler that (a) only reacts when the viewport WIDTH changes by more than 80 px,
  so a URL-bar height change never moves the page, and (b) keeps a running anchor
  (page number + fraction inside that page) from scroll events, then re-applies it after the
  app rebuilds the layout (retrying while the page list is being rebuilt).

### Measured (before -> after, same script, same lecture)
- Tablet 800x1280 -> 1280x800, mid page 40: in-page offset 66 px (page top) -> 931 px
  (= 52% into the page, the same 52% it was before rotating).
- Rotating back: 618 px vs 586 px originally (32 px drift on a 1,126 px page, ~3%).
- Phone 390x844 -> 844x390: fraction 0.769 -> 0.785, and back to 0.822 (~5% drift).
- Height-only change (390x844 -> 390x800, like a URL bar): scroll unchanged (22,015 -> 22,015).
- Plain open with no rotation: unchanged (page top, as before).

### Also verified this round (no change needed)
- Tablet layout: no horizontal overflow (scrollWidth == clientWidth at 800 and 1,280 px), the
  page fills 99.5% / 99.7% of the width, header 54 px at the top with the viewport under it,
  search bar full width (1,280x47) with counts, jump to page 300 renders, notes save.
- Pinch zoom on the tablet: page width 1,276 px -> 3,190 px.
- Background: freeze/thaw keeps the page, the scroll position and the note.
- Tab discarded (full reload): the library shows «وقفت عند صفحة 40» and both the lecture card
  and «كمّل» resume on page 40; the per-page note is restored and swaps correctly between pages.
- Scrolling updates the saved position (scrolled to page 40 -> stored key 40 -> resumed on 40).
- Typing a note and rotating the tablet does not lose the text.

### Not changed (needs your OK first, both are visual)
- The «المزيد» sheet on a tablet stretches its buttons across the full 1,280 px width.
- The version chip sits over the bottom-right of the pager row on a tablet.

## v154 — 2026-12-25 (الحفظ في الذاكرة المحلية لما المساحة تخلص + أرقام الأداء)

### What changed (for the user)
- لو مساحة التخزين خلصت، أي محاولة حفظ (مكان الصفحة، ملاحظة، كارت) بقت تفشل بهدوء:
  القراءة تفضل شغالة والصفحات تتنقل عادي، ويطلع تنبيه واحد بالعربي إن التطبيق مش قادر يحفظ.

### What was wrong
- `write=(k,v)=>localStorage.setItem(k,JSON.stringify(v))` threw synchronously. Callers either
  swallowed it (only the notes strip said «تعذر الحفظ: مساحة التخزين ممتلئة») or dropped it
  into `status(e.message)`, which the continuous-mode status immediately overwrites, so the
  reader was never told and a failing write could break the render path that called it.

### Fix (1 change in sha3rawy-4.0.html + the cache bump in the worker)
- `write` is now try/catch: on a quota error it shows one toast per session
  («مساحة التخزين خلصت — التطبيق مش قادر يحفظ مكان الصفحة والملاحظات. امسح محاضرة مش محتاجها.»)
  and returns instead of throwing.
- `sha3rawy-sw.js`: CACHE -> sha3rawy-study-v154, no logic change.

### Measured (400-page 43.6 MB scanned lecture with an OCR text layer, phone 390x844 dpr2)
- import: 1,351 ms (file read + IndexedDB write + first page)
- open a saved lecture: 698 ms to the first page visible
- scroll 50 pages: 89 frames, avg 17 ms, p50 17 ms, p95 17 ms, max 99 ms
- search: hit 183 ms («1 نتيجة في الصفحة 397 · 1/1»), miss 642 ms («مفيش نتائج…»)
- memory after open: 28 MB JS heap; pdf.js alone: parse 168 ms, text scan of 400 pages 205 ms
- No measurable slowness at this size, so nothing was optimised there. An earlier suspicion
  that search hung was my own measurement error (I was watching #status while find-all.js
  reports in its own #faBar); the numbers above are the corrected measurement.

### Verified
- localStorage filled to a real QuotaExceededError: saving a note shows the toast once, pages
  keep advancing 1→2→3, reading stays alive, no console errors, the note is not half-saved.
- Page-position writes that do not grow storage still succeed silently (no false alarms).
- Normal profile: import and open unchanged.

### Not done this round
- Tablet 800x1280 numbers and the background / incoming-call / screen-off resume test.

## v153 — 2026-12-24 (المحاضرات بتفتح حتى لو الذاكرة مليانة — الإصلاح الحقيقي في الـ worker)

### What changed (for the user)
- لو مساحة التخزين على الجهاز مليانة خالص، المحاضرات المحفوظة بقت تفتح فعلاً. v152 حمى
  حفظ التحديث، لكن محرك عرض الـ PDF نفسه كان بيفشل في التحميل، فالقراءة مكانتش بتفتح.
- لو محرك الـ PDF مش متحمّل أصلًا (أول مرة بدون إنترنت)، بقى يقولك بالعربي بدل ما يسكت.

### What was wrong (measured)
- The service worker's fetch handler cached inside the same try as the fetch:
  `const response = await fetch(...); if(response.ok) await cache.put(...); return response;`
  inside `try{...}catch(err){... throw err}`. On a full disk `cache.put` throws
  QuotaExceededError, control jumps to catch, `cache.match` misses, and the handler rethrows,
  so a perfectly good network response is turned into a network failure. The dynamic import of
  `pdf.worker.mjs` (1.4 MB, not in the precache list) is exactly such a request, so `open()`
  failed with «Setting up fake worker failed: Failed to fetch dynamically imported module…»
  and the reader never opened, however tolerant the IndexedDB write was.
- Measured before/after on the same sequence (fresh profile, import `lecture300.pdf`, reload,
  fill the origin until a real `abort: QuotaExceededError`, tap the lecture):
  old worker -> `reading:false`, worker error in the toast, 0 pages rendered;
  new worker -> `reading:true`, 300 pages, «1 / 300», one-time toast
  «مساحة التخزين خلصت — المحاضرة بتفتح عادي، بس التطبيق مش قادر يحفظ آخر صفحة كنت فيها…».
- The failure also hit with 1.2 MB of headroom, because caching the 1.4 MB worker exceeded it.

### Fix (2 changes)
1. `sha3rawy-sw.js`: `caches.open()` and `cache.put()` are now best-effort (`try/catch`), and
   the network-error branch only falls back to the cache when a cache handle exists. Offline
   behaviour is unchanged; a failed cache write can no longer fail the response.
2. `sha3rawy-4.0.html`, one line in `open()`: `if(!pdfjs){alert('محرك عرض PDF لم يُحمَّل بعد…');return}`
   -> `if(!pdfjs){const m='محرك عرض PDF مش متحمّل — التطبيق محتاج اتصال بالإنترنت مرة واحدة الأول، وبعدها بيشتغل من غيره.';status(m);dToast(m,8000);return}`
   (alert() is invisible in the installed app).

### Verified
- Storage-full guards re-checked on the live v152 build with a real rejection (5th 200 KB write
  aborted with QuotaExceededError): importing a new lecture showed
  «مساحة التخزين خلصت، فمقدرتش أحفظ «scan40.pdf» — حجمه 4.1 ميجا…»; picking the same file again
  showed it again; the favourite and the subject both showed the Arabic message and left the
  card unchanged; delete went through and freed the space (correct).
- The one failing check was opening a stored lecture while full, and that is what this version
  fixes; re-verified with the shipped bytes (see the before/after above).
- Normal profile: import -> reader opens at 1/300, no toast, no console errors, SW registered.
- PDF engine unavailable (CDN blocked): visible Arabic toast instead of an invisible alert.

### Caveats
- The storage-full state is produced with Chrome's quota override plus real writes until the
  quota rejects; not a physically full phone.
- A new service worker only takes control after one reload of the app.
- No layout change.

## v152 — 2026-12-24 (المكتبة بتفضل شغالة والذاكرة مليانة)

### What changed (for the user)
- لو مساحة التخزين على الجهاز خلصت، المحاضرات اللي عندك بقت تفتح عادي زي أي وقت. قبل كده
  كانت بتضغط على المحاضرة ومفيش حاجة بتحصل، وانت مش عارف ليه.
- أول مرة تفتح محاضرة والمساحة مليانة، بيطلع تنبيه صغير مرة واحدة إن التطبيق مش قادر يحفظ
  آخر صفحة كنت فيها — والمحاضرة نفسها شغالة عادي.
- لو نجمة المفضلة أو اسم المادة أو الحذف فشل، بقى يقولك بالعربي إن المساحة خلصت، والنجمة
  بترجع زي ما كانت بدل ما تفضل مبينة إنها اتحفظت وهي مش متحفظة.

### What was wrong (technical, measured on the live v151 build)
- `open()` awaited `store('readwrite',s=>s.put(f))` (last-page + thumbnail) BEFORE adding
  `body.reading`, so a quota failure threw before the reader appeared. Measured with 900 KB of
  quota headroom: the file was stored (1 card) but the reader never opened (`reading:false`),
  and the only trace was `alert('تعذر فتح الملف: '+e.message)` with an EMPTY message
  (`QuotaExceededError.message` is `''`); `alert()` is invisible in the installed PWA.
- The library action sheet (favourite, subject, delete) awaited `store(...)` with no catch:
  a failed write was an unhandled rejection with no message, and the star showed the new value
  in memory while the database still had the old one.

### Fix (8 edits, all inside sha3rawy-4.0.html)
1. `imErr(name,err,size)` -> `imErr(name,err,size,verb)`; the non-quota text uses the verb
   («تعذر فتح «x»», «تعذر حذف «x»») and the quota text says «فمقدرتش أمسح» for delete.
2. `imErr`'s `navigator.storage.estimate()` is raced against a 1.2 s timer, so a slow estimate
   can never delay or swallow the message.
3. `let doc=null,...,lang='ar';` -> added `openFullWarned=false`.
4. `open()`: the record write is wrapped in try/catch; a quota error is tolerated (the lecture
   opens) with a one-time toast, any other error still throws as before.
5. `open()` catch: `status(e.message);alert('تعذر فتح الملف: '+e.message)` -> `imErr(f.name,e,f.data.byteLength,'فتح')`.
6. Favourite: try/catch, revert `f.fav`, re-render, `imErr(f.name,e,f.data.byteLength,'حفظ التغيير في')`.
7. Subject: keep the old folder, revert on failure, `imErr(...,'حفظ المادة في')`.
8. Delete: try/catch, `imErr(f.name,e,f.data.byteLength,'حذف')`.

### Verified (local copy of the exact shipped bytes, disposable profile, 390x844 dpr2)
- Normal profile: import -> reader opens at 1/300; favourite toggles and survives a reload;
  delete removes the card; no toasts, no dialogs, no console errors.
- A one-shot `QuotaExceededError` injected on the pdf store's `put`/`delete` (the same
  API-level rejection a full disk produces):
  - opening a stored lecture: the reader OPENS at 1/300 plus the one-time toast
    «مساحة التخزين خلصت — المحاضرة بتفتح عادي، بس التطبيق مش قادر يحفظ آخر صفحة كنت فيها. امسح محاضرة مش محتاجها.»
  - favourite: «مساحة التخزين خلصت، فمقدرتش أحفظ «lecture300.pdf» — حجمه 0.3 ميجا…», the star stays ☆
  - delete: «مساحة التخزين خلصت، فمقدرتش أمسح «lecture300.pdf» …», the card stays
  - delete without the injection: the card is removed normally.

### Caveats
- The failures were injected as `QuotaExceededError` on the pdf object store, the same rejection
  a genuinely full disk produces; the real-quota path for imports was verified in v151. Not a
  physically full phone.
- No layout change. The new visible elements are two toasts that appear only when a save fails.
- Left uncovered on purpose: localStorage writes (page position, notes, cards) when the disk is
  full.

## v151 — 2026-12-23 (لما مساحة التخزين تخلص: رسالة واضحة بدل ما يقف ساكت)

### What changed (for the user)
- لو مساحة التخزين على الجهاز خلصت وانت بتضيف محاضرة، التطبيق بقى يقولك بالعربي إن
  المساحة خلصت، ويقولك حجم الملف، ولو المساحة الفاضلة أقل من الملف بيقولك فاضل قد إيه.
  الأول كان بيحاول يحفظ وبعدين يقف ساكت من غير أي رسالة — تحس إن زرار «+ PDF» مش شغال.
- بعد ما تمسح محاضرة قديمة، اختيار نفس الملف تاني بقى شغال (قبل كده اختيار نفس الملف
  تاني مكانش بيعمل حاجة أصلًا).
- نفس الرسالة بقت بتظهر في إضافة الملفات المساعدة، وملف أكبر من ١٠٠ ميجا بقى يقولك
  السبب بالعربي بدل رسالة مش بتظهر في وضع التطبيق المثبّت.

### What was wrong (technical, measured on the live v150 build)
- `store()` settled only on `tx.oncomplete` / `tx.onerror`. A quota failure aborts the
  transaction and no transaction-level `onerror` fired (measured), so the promise never
  settled: `await store(...)` inside `$('file').onchange` hung forever, the `catch` never
  ran, and the screen showed nothing. Import into a 900 KB quota: no card, no status, no
  console error, promise pending.
- Even when it did reject, `catch(e){status(e.message)}` wrote into `#status`, which only
  exists on the reader screen, and `QuotaExceededError.message` is the empty string.
- The multi-file import used `alert(f.name+': '+err.message)`; `alert()` is invisible in an
  installed PWA.

### Fix (5 edits, all inside `sha3rawy-4.0.html`)
1. `store()`: `tx.onabort=()=>rej(tx.error||new Error('توقف الحفظ'))` added next to `tx.onerror`.
2. New `imErr(name,err,size)` (inserted just before `$('file').onchange`): builds an Arabic
   message, shows it with `dToast(msg,9000)` (the existing bottom toast, visible on every
   screen and in standalone) plus `status()`; quota detected by `name==='QuotaExceededError'`
   or `code===22`. Prints the file size always, and the remaining app space only when the
   `storage.estimate()` figure is smaller than the file, so it never prints a reassuring
   number while a save just failed.
3. `$('file').onchange`: `catch(e){status(e.message)}` -> `catch(e){imErr(f.name,e,f.size)}`
   and `finally{e.target.value=''}` so re-picking the same file fires `change` again.
4. Multi-file import: `catch(err){alert(...)}` -> `catch(err){imErr(f.name,err,f.size)}`.
5. `dToast(msg)` -> `dToast(msg,ms)`, default duration unchanged at 2300 ms.

### Verified (local test copy = the shipped bytes, disposable profiles, 390x844 dpr2)
- 900 KB quota + `lecture300.pdf` (303,432 B): toast and status
  «مساحة التخزين خلصت، فمقدرتش أحفظ «lecture300.pdf» — حجمه 0.3 ميجا. امسح محاضرة مش محتاجها وجرب تاني.»
  library unchanged (0 cards), IndexedDB `pdf` store empty, no console errors, toast fades at 9 s.
- Same file picked again while still full -> same message (the input resets).
- Quota raised to 60 MB, same file picked again -> reader opens on page 1/300, 1 card,
  record 303,432 B.
- Low free space (estimate stubbed to 2 MB) + `scan40.pdf` (4.1 MB):
  «… — حجمه 4.1 ميجا وفاضل للتطبيق حوالي 2 ميجا. امسح محاضرة مش محتاجها وجرب تاني.»
- Multi-file import of a 101 MB file: «تعذر إضافة «big101.pdf»: الحد الحالي 100 MB لكل ملف» (visible).
- Normal profile, normal import: unchanged («قراءة متصلة», 1 card).

### Caveats
- "Storage full" was produced with Chrome's own quota override
  (`Storage.overrideQuotaForOrigin`), which enforces the real IndexedDB quota and throws the
  real `QuotaExceededError`; it is not a physically full phone disk.
- `navigator.storage.estimate()` is wrapped in try/catch: where it is unavailable the message
  still appears, just without the free-space figure.
- No layout or design change. The only new visible element is an error toast, and it appears
  only when a save actually fails.
- `store()` is shared, so favourites/folder/delete writes now settle instead of hanging when
  the disk is full, but those paths still show no message of their own (they are a few KB and
  only fail when the device is completely full). Left for a later round.

## v150 — 2026-12-23 (جدول المراجعة بقى جوّه النسخة الاحتياطية)

### What changed (for the user)
- لما تعمل نسخة احتياطية (الملاحظات أو الملف الكامل) وتستعيدها على تليفون تاني،
  جدول المراجعة بتاع المصطلحات بيمشي معاها: التواريخ اللي كل كلمة مستحقة فيها
  بتفضل زي ما هي، مش كلهم يرجعوا مستحقين من أول يوم.
- النسخ القديمة اللي معمولة قبل التحديث ده بتستعيد عادي، ومابتلمسش الجدول اللي
  على الجهاز.

### What was wrong (technical)
- v149 made `review-plus.js` write grades to the `srs` key, but neither backup allowlist
  covered it: the JSON export/restore regex was `^(ink:|note:|marks:|page:|cards$|sr4$)`
  and the ZIP export key was `^(ink:|note:|marks:|page:|pref:|cards$|sr4$)`. So a backup
  carried the cards and lost every due date; restoring on another phone brought the terms
  back as if they had never been reviewed.

### Fix
- `srs$` added to the JSON export filter, to the JSON restore validation and to `studyKey4`
  (the ZIP manifest's notes key). No format change: the key travels as an ordinary entry,
  so old backups stay valid and the ZIP manifest version stays 2.

### Verified (disposable profiles, local test copy, no console errors)
- Profile A: three terms saved, all reviewed «عرفتها» → `srs` with `iv: 2` and due dates.
  Exported the notes JSON (305 B) and the full ZIP (447 B); both contain the `srs` entry.
- Fresh profile B: restored the JSON → cards `kidney, liver, heart` and the **same due
  timestamps** (`1798207141854`, `1798207142508`, `1798207143163`), counter «مستحق اليوم: 0 من 3».
- Fresh profile C: restored the ZIP → identical cards, due timestamps and counter.
- Old-backup case: a JSON with only `cards` restored into a profile that already had its own
  `srs` → cards replaced, the existing schedule left untouched, no error. On a fresh phone
  the same old backup brings the terms back with no schedule, so they all count as due once.

## v149 — 2026-12-23 (المراجعة بقت بتفتكر: مستحق اليوم بقى رقم حقيقي)

### What changed (for the user)
- لما تراجع مصطلح وتقول «عرفتها»، التطبيق بقى يفتكر كده: المصطلح مابيرجعش بكرة،
  بيرجع بعد يومين، وبعدها ٤، وبعدها ٧… ولو قلت «مش متأكد» بيرجع بكرة.
- «مستحق اليوم: ٣ من ٣» بقى بيتغيّر فعلاً بعد المراجعة («٠ من ٣»)، وبيفضل صح بعد
  ما تقفل التطبيق وتفتحه.
- لو مفيش حاجة مستحقة وضغطت «مراجعة» برضه، بيمشي معاك في كل المصطلحات ويقول لك
  في الآخر «مراجعة زيادة (مفيش حاجة مستحقة النهاردة)».

### What was wrong (technical)
- The app has a real spaced-repetition store (`srs` in localStorage, intervals ×1.8 / ×2.6,
  capped at 60 days) and the study panel's «مستحق اليوم» counter reads it — but the review
  panel that actually runs (`review-plus.js`, which takes over `#reviewStart`) never wrote to
  it. Measured on the live v148 build: three terms saved → «مستحق اليوم: 3 من 3», `srs` null;
  reviewed all three as «عرفتها» → summary «عرفت 3 من 3 · كلهم تمام», `srs` still null, counter
  still «3 من 3», and still «3 من 3» after a reload. Every term was due again, every day.

### Fix
- `review-plus.js` grades into the same `srs` shape the app already uses (n, iv, due, last;
  same interval maths), refreshes the «مستحق اليوم» line after every grade, and builds its
  queue as: terms that are due first, then the ones he flagged «مش متأكد», then the rest.
  When nothing is due and he starts a review anyway, the summary says it is an extra review.

### Verified (local test copy, 390x844, no console errors)
- Three terms → review all «عرفتها» → `srs` written with `iv: 2`, counter «0 من 3», unchanged
  after a reload.
- Second review with nothing due → queue still runs, summary «مراجعة زيادة (مفيش حاجة مستحقة
  النهاردة) · عرفت 0 من 2 · 2 محتاجين مراجعة», and grading «مش متأكد» set `iv: 1` with
  `due` tomorrow and flagged both terms.

## v148 — 2026-12-22 (التظليل بقى شغال على التليفون)

### What changed (for the user)
- تقدر تظلّل جملة في المحاضرة بإيدك: اضغط على الكلمة، وبعدها من الشريط اللي بيطلع
  فيه «تظليل / تحته خط / شطب / ملاحظة» — والتظليل بيفضل محفوظ على الصفحة بعد ما
  تقفل وتفتح. قبل كده الشريط ده ماكانش بيظهر خالص على التليفون، فالتظليل الوحيد
  كان بالقلم وخلاص.
- ولو الصفحة نصها مش مرتّب (الملفات اللي زي ديك), التطبيق بيسيبك تحدد جملة عادي
  وتظلّلها، بس لسه مايحفظش حرف واحد في المراجعة.

### What was wrong (technical)
- `annotations.js` built its selection from `window.getSelection()`. The app's own picker
  calls `getSelection()?.removeAllRanges()` on every pointerup and then draws its own
  `.study-selection` marks, so `collectRects()` always saw a collapsed selection: measured on
  the live v147 build at 390x844 with touch, after tapping a word the bar's computed display
  was `none` and nothing could be highlighted. The pen worked; the text tools did not.
- A second, smaller problem: v145's `word-pick.js` stopped propagation on pages it refuses,
  which also killed the app's picker, so «تحديد جملة» and copy did nothing there even though
  the refusal message suggested them.

### Fix
- `annotations.js` gains `appSelectionRects()`: when there is no native selection it reads the
  app's own `.study-selection` marks (rects relative to the page slot, text from the term box)
  and shows the same bar. A MutationObserver on the page container re-checks when the app draws
  its marks, since those appear after our pointerup. The bar is no longer auto-hidden while
  those marks are on screen.
- `word-pick.js` now refuses by blocking only the card save, and lets the app's picker run, so
  «تحديد جملة» and «نسخ» keep working on pages whose text order cannot be trusted.

### Verified (local test copy, 390x844, touch emulation, no console errors)
- sample.pdf: tap «Physiology» → bar appears (`display: flex`), «تظليل» → one `.annMark`
  rendered and one `ann:` entry with the word and its rect; after a reload and reopening the
  file the mark is still drawn.
- ar-text3.pdf (the file whose layer is in visual order): tap → bar appears; «تحديد جملة» →
  41 marks; «تظليل» → one entry with 41 rects and 41 `.annMark` drawn; saving a word to the
  review is still refused with the message.

## v147 — 2026-12-22 (نص الـPDF بقى يتنسخ منه تعريف كامل)

### What changed (for the user)
- الـPDF اللي بيطلع من الصور بقى النص العربي فيه مقروء بترتيب صح في السطور العربي
  الخالصة: تقدر تنسخ تعريف كامل من المحاضرة وتلزقه زي ما هو، مش كلمات مبعترة.
- البحث زي ما هو شغال، وبقى بيلاقي كلمات أكتر شوية.

### What was wrong (technical)
- v146 drew every OCR word as its own text object, so extractors sorted the objects by
  position and the line order came out scrambled: measured 61% of the source words findable
  and only 30% of adjacent word pairs preserved (poppler).
- Two obvious alternatives were measured and rejected: drawing the whole line in logical
  order (35% words / 17% pairs — extractors reverse Arabic in lines that contain Latin), and
  drawing the whole line in visual order (18% / 12%). An RLM mark at both ends changed nothing.

### Fix
- Lines are grouped from the OCR word boxes. A line with no Latin letters or digits is drawn
  as one string in logical order, right-to-left, so the extractor keeps it as one readable
  run. A line that mixes Arabic with English terms or numbers is still drawn word by word
  (Arabic in the Noto Naskh subset, Latin in Helvetica), which is the shape that keeps those
  words findable.

### Verified (local test copy, 390x844, the same four photos)
| | v146 | v147 |
|---|---|---|
| source words findable (poppler) | 61% | 62% |
| adjacent word pairs preserved (poppler) | 30% | **40%** |
| same, pymupdf | 37% | **44%** |
- On the cleanest photo (page 4) the title and a full definition line now extract as whole
  sentences: «السابعة : وظائف الكلى» and «الجسم من الفضلات عن طريق الفلترة . وبتنظّم كمية الماء
  والأملاح في الدم.»
- Lines carrying English terms (GFR, CKD, Creatinine, numbers) still come out word by word.
- Export time unchanged (~4.5 s for four pages), file 253,136 B.

## v146 — 2026-12-21 (صور → PDF بقى فيه نص يتقرا ويتدوّر عليه)

### What changed (for the user)
- لما تحوّل صور المحاضرة لـPDF، الملف بقى جوّاه نص حقيقي: تقدر تدوّر على كلمة في
  أي قارئ PDF، وتنسخ منها، مش صورة وخلاص. قبل كده الملف كان صور بس ومفيش أي حرف
  جوّاه — البحث فيه كان بيرجع صفر دايمًا.
- الحفظ بقى بياخد وقت أطول شوية (حوالي ثانية لكل صورة) لأنه بيقرا الصفحة الأول،
  وبيكتب لك «بقرا الصفحة ٢ من ٤…» وهو شغال.
- لو حصلت أي مشكلة في القراءة أو الخط، الـPDF بيتحفظ زي الأول بالصور — الحفظ
  مايقفش أبدًا.

### What was wrong (technical)
- `photo-to-pdf.js` `save()` drew each photo as a JPEG on an A4 page with pdf-lib and
  nothing else. Measured on the live build with four phone-style photos (glare, tilted,
  shadow, Arabic+English): 4 pages, 232,950 B, export 493 ms, and **0 characters of text on
  every page** — `pdftotext` and pdf.js both returned nothing, so the file is not searchable
  or selectable in any reader outside sha3rawy.

### Fix
- At save time each page's canvas is OCR'd (tesseract.js `ara+eng`, same preprocessing idea as
  `ocr.js`: grayscale + contrast, 1400 px) and every recognised word is drawn on the page as
  invisible text (`opacity: 0`) at its own box, scaled from canvas pixels to the A4 image rect.
  Arabic words use an embedded subset of Noto Naskh Arabic (`NotoNaskhArabic-Regular.ttf`, new
  repo file, precached); Latin-only words use Helvetica so they are encodable too.
- Progress is reported per page; the whole text layer is wrapped in try/catch so a failed OCR
  or font load still saves the image-only PDF.

### Verified (local test copy, 390x844, fresh profile, same four photos)
| | before | after |
|---|---|---|
| text characters in the 4-page export | 0 | 3,033 (per page 147 / 329 / … ) |
| search «الفلترة» in poppler | 0 hits | 3 hits |
| search «الكلوية» / «الكلى» / «الجسم» / «الفضلات» | 0 | 4 / 4 / 4 / 4 |
| Latin terms | 0 | «Potassium» 1, «CKD» 1; «Creatinine», «GFR», «Dialysis» still 0 (OCR read them wrong) |
| export time, 4 pages | 493 ms | ~4.6 s |
| file size | 232,950 B | 257,329 B |
- Crop / rotate / reorder with three photos still works with the new save path: 90° rotation,
  crop and reorder all land in the exported pages, 3.8 s for three pages.
- No console errors in either flow.

## v145 — 2026-12-21 (الكلمة العربي بقت كلمة، مش حرف)

### What changed (for the user)
- لما تضغط على كلمة في محاضرة عربي، التطبيق بقى يحدد الكلمة نفسها («الهضمي») بدل
  حرف واحد («ﻲ»)، والكلمة دي هي اللي بتتحفظ في المراجعة وبتروح للقاموس والترجمة.
- ولو صفحة نصّها مش مرتّب بحيث مينفعش يتأكد من الكلمة، بيقول لك كده ومش بيحفظ أي
  حرف — أحسن من إنه يحفظ حاجة غلط.

### What was wrong (technical)
- The reader picked words out of the DOM text layer, one span at a time. Arabic PDFs
  built by wkhtmltopdf-style tooling emit one presentation-form glyph per span, so a tap
  selected a single letter: measured on the live build, tapping a word and pressing
  «حفظ» stored «ﻲ» in `cards`, and the review card read «ﻲ» with «مش موجود في القاموس».
- Gluing spans back together in DOM order is not a fix: in one of the test files the spans
  run in visual order and the glyph rects do not map to logical order, which produced
  confident wrong words («لجها» for «الجهاز»). A wrong word is worse than a letter.

### Fix
- New `word-pick.js` (loaded from `file-guard.js`, precached by the SW). It reads the page's
  own text items from pdf.js (`getTextContent`) and rebuilds words from them: items are
  grouped into lines, and a line whose Arabic items run right-to-left (x decreasing) is
  treated as logical order — trusted; a line whose items run left-to-right is flagged as
  visual order — untrusted. Characters are folded with NFKC, words are cut on whitespace,
  punctuation and gaps larger than 0.16 × glyph height.
- A tap resolves to the nearest word. Trusted + at least two Arabic letters → the word goes
  into the term box, the app's single-glyph mark is hidden and replaced by a word-sized
  mark, and «حفظ»/«نسخ» are taken over so they use that word.
- Untrusted page or a one-letter result → nothing is saved, the term box is cleared and the
  reader says «نص الصفحة دي مش مرتّب…» or «مش عارف أحدد الكلمة دي… اقرأ الصفحة الأول».
- English pages are untouched: the module steps aside and the app's own picker runs.

### Verified on four different Arabic pipelines (fresh profile per file, 390x844)
| file | how it was made | tapped | stored |
|---|---|---|---|
| ar-wk.pdf | HTML → wkhtmltopdf (normal Arabic font, per-glyph layer) | محاضرة / الجهاز / لهضمي | محاضرة / الجهاز / لهضمي |
| ar-word.pdf | .docx → LibreOffice PDF export (one item per line) | المحاضرة / الجهاز | المحاضرة / الجهاز |
| ar-ocr.pdf | page image + per-word invisible text layer (OCR-style) | المحاضرة / الجهاز | المحاضرة / الجهاز |
| ar-glyph.pdf | per-glyph visual-order layer (the old test deck) | any word | refused: «نص الصفحة دي مش مرتّب…», `cards` untouched |
- Latin: tapping «Physiology» in sample.pdf still stores «Physiology» with the app's own mark.
- 300-page lecture with the module loaded: 426 ms to reading / 677 ms to painted page
  (baseline before this change: 532 / 686), heap 9 MB, 6 canvases 17 MB — no regression.

## v144 — 2026-12-21 (رقم الصفحة بقى يوصلك على طول)

### What changed (for the user)
- أول ما تفتح محاضرة كبيرة وتكتب رقم صفحة، التطبيق بقى يوديك للصفحة على طول. قبل كده
  أول طلب بعد الفتح كان بيروح هدر: تكتب ١٢٠ والصفحة ما بتتغيّرش، وتكتبه تاني فيشتغل.
- ولو علّمت صفحة بعد ما قفزت لها، العلامة بقت بتتسجّل على الصفحة الصح.

### What was wrong (technical)
- The shell's `#pagejump` handler is `if (doc && !busy) { page = ...; render(); }`. While a
  300-page lecture is still mounting, `busy` is true, so the change event is swallowed with no
  feedback and the input keeps showing the number the user typed.
- Measured on the live v143 build (390x844 dpr2, fresh profile, 300-page lecture): a jump to
  page 120 issued right after the reader opened left the counter on «1 / 300»; the next five
  jumps (240, 60, 300, 15, 180) all landed. In a second run, a bookmark taken right after a
  swallowed jump stored page 41 instead of the page that was typed.

### Fix
- New `pagejump-retry.js` (loaded from `file-guard.js`, added to the SW precache): it watches
  `#pagejump` changes in the capture phase and, if the counter has not moved to the target
  after 180 ms, re-dispatches the same change every 150 ms until it does (max 12 tries, ~1.8 s).
  It never clamps the number itself, because the app already clamps to the open document's page
  count — an early clamp would have used the previous document's page count.

### Verified (local test copy, fresh profile, no console errors)
- 390x844: first jump right after opening a 300-page lecture → 120 ✓ (was 1), then 240, 60,
  300, 15, 180 → all 5 ✓.
- bookmark taken 80 ms after a jump → stored [90] and the counter read 90 ✓.
- small 8-page lecture: jumps 5, 8, 2 → all ✓; then open the 300-page lecture and jump to 40
  immediately → 40 ✓ even though the input still carried the old file's max.
- out of range (999 on a 300-page lecture) → lands on 300 and the retry stops.
- 800x1280: same results; the ‹ › page buttons still work.

## v143 — 2026-12-20 (زر «+ مادة» بقى بيعمل حاجة فعلاً)

### What changed (for the user)
- زر «+ مادة» في شريط المواد كان بيطلب منك اسم المادة وبعدها مفيش أي حاجة بتحصل: الاسم
  بيضيع والمادة مش بتتعمل. دلوقتي بيسألك الاسم، وبعدها بيعرض لك محاضراتك تختار واحدة
  تتنتقل للمادة الجديدة على طول.
- بعد كده المادة بتظهر في الشريط بعددها، وتقدر تحط فيها باقي المحاضرات من زر «مادة»
  اللي على كل محاضرة — والمادة الجديدة بقت موجودة في القايمة هناك من أول لحظة.

### What was wrong (technical)
- `folders.js` built the subject chips and the sheet's options from the files' own `folder`
  field only, so a subject with no files could not exist. The «+ مادة» chip called
  `sheet(null)`, and in that state `doAdd()` just appended a button to the sheet's list, while
  `mk()` on every option started with `if (!rec) { el.remove(); return; }`. Result: typing a
  name and pressing «أضف» closed the sheet and discarded the name. Measured on the live v142
  build: after «+ مادة» → «فسيولوجي» → «أضف» the bar still read «كل المواد 2 · + مادة» and the
  per-file sheet offered only «بدون مادة».
- The working path (create a subject from a file's «مادة» sheet) was never broken: measured
  «فسيولوجي 1» in the bar, filter narrowed to that file, and it survived a reload.

### Fix
- `sheet(rec, {create:true})` from the bar: after the name, the sheet switches to a file list
  (newest first, each row shows its current subject) and assigning a file creates the subject
  in one step. In create mode the sheet no longer shows the subject rows, since no file is
  selected yet.
- No new storage and no orphan labels: a subject still exists only as long as a file carries
  it, so an unused name cannot pile up in the bar.

### Verified (local test copy, fresh profile, no console errors)
- «+ مادة» → «فسيولوجي» → pick `sample.pdf` → bar «فسيولوجي 1», filter shows only that file.
- second file assigned from its own «مادة» sheet → «فسيولوجي 2»; survived a reload.
- unassign both → chip disappears, bar back to «كل المواد 2 · + مادة».
- existing path unchanged: «مادة» on a card still lists «بدون مادة» + the subjects.

## v142 — 2026-12-20 (البحث في المكتبة بقى يلاقي المحاضرات الجديدة)

### What changed (for the user)
- لما تضيف محاضرة جديدة، البحث في المكتبة بقى يلاقيها فورًا. قبل كده كان بيدوّر في
  الفهرس القديم بس، فالمحاضرة اللي لسه ضايفها كانت بترجع «مفيش نتائج» لحد ما تقفل التطبيق
  وتفتحه تاني.
- ولو حذفت محاضرة، نتايجها بتختفي من البحث على طول بدل ما تفضل تظهر وانت تضغط عليها وتلاقيها مش موجودة.

### What was wrong (technical)
- `library-search.js` cached the index in a module variable (`let index = null`) and `panel()`
  only called `build()` when `index` was falsy. Nothing invalidated it when the library changed,
  so the index lived for the whole session. Measured on the live v141 build: after indexing one
  file («1 ملف · 8 صفحة متفهرسة»), importing a second 3-page file and reopening the panel still
  said «1 ملف · 8 صفحة متفهرسة»; a word that appears only in the new file («الببسين») returned
  nothing, while a word from the old file still returned 4 hits.
- Deletions had the same problem in reverse: the index kept the removed file and its pages.

### Fix
- New `libSig()` reads the stored file ids from IndexedDB and joins them into a signature.
  `build()` records the signature it built from (`indexSig`); `panel()` compares the live
  signature with it on open and rebuilds when they differ. Unchanged library → no rebuild
  (measured 17 ms to reopen the panel with 2 files already indexed).
- Per-file page text stays cached in localStorage as before, so a rebuild only re-parses files
  that are actually new.

### Verified (local test copy, 390x844 dpr2, fresh profile)
- index 1 file → «1 ملف · 8 صفحة» → import a second file → reopen → «2 ملف · 11 صفحة»
- «الببسين» (only in the new file) → 3 نتائج, all ar-text3.pdf, pages 1/2/3
- «Cardiac» (old file) → still 4 نتائج
- delete the new file → reopen → «1 ملف · 8 صفحة», and «الببسين» returns nothing (no stale rows)
- no console errors

## v141 — 2026-12-19 (البحث العربي بيوديك للصفحة وبيعلّم الكلمة)

### What changed (for the user)
- لما تدوّر على كلمة عربي في محاضرة، التطبيق بقى يوديك للصفحة اللي فيها الكلمة فعلاً ويعلّمها
  بلون في الصفحة — زي بحث الإنجليزي بالظبط. قبل كده كان بيقول «لاقيته في صفحة كذا» والقارئ
  واقف مكانه، ومفيش أي علامة بتوريك الكلمة فين.
- الكلمة اللي مش موجودة بقت بتمسح العلامة القديمة بدل ما تسيب علامة نتيجة قديمة على الصفحة.
- ومفيش رسالة متناقضة: كان بيظهر تحت البحث «مفيش نتائج» في نفس اللحظة اللي الصفحة بتتنقل فيها.

### What was wrong (technical)
- `library-search.js` `arabicFindNow()` set `#pagejump` and dispatched `change` once. The app's
  handler is `if (doc && !busy) { page = ...; render() }`, so a jump issued while the reader was
  still rendering was silently dropped: measured on the live v140 build, from page 3/3 with
  «المعدة» the status said «لاقيته في صفحة 1» while the counter stayed on 3/3.
- Nothing highlighted the hit. `find-all.js` highlights Latin hits by matching `.textLayer span`
  text, but Arabic PDFs emit one presentation-form glyph per span («ﻲ», «ﻤ», «ﻀ», «ﻬ», «ﻟ» …), so
  no single span ever contains a word and the match found nothing.
- The click hook used `stopPropagation()`, which does not stop another capture listener on the
  same node, so `find-all` also ran and printed «مفيش نتائج» into its bar while the Arabic result
  was correct.

### Fix
- `arabicFindNow()` now retries the jump up to 14 times (250 ms apart) until the counter actually
  reaches the target page, and only then reports «لاقيته في صفحة N»; if it never moves it says
  «الصفحة اللي فيها النتيجة هي N» instead of pretending it navigated.
- `find-all.js` `paintHits()` gained a glyph-run fallback: when no span contains the needle, it
  concatenates consecutive span texts (NFKC-normalised, so presentation forms fold to base
  letters), tests both reading directions, and marks the spans that make up the word. Latin
  matching is unchanged and runs first.
- `window.__sha3rawyFind` now exposes `paint` and `clear`; `arabicFindNow()` clears the previous
  marks at the start of every search and paints the new hit after the jump.
- The Arabic search hook now calls `stopImmediatePropagation()` and hides `#faBar`, so only one
  search path speaks.

### Verified (local build, same bytes as the batch, 390x844, no console errors)
- Arabic digital PDF (3 pages, text layer of presentation-form glyphs), searched «المعدة» from
  page 3/3: reader moved to 1/3, 7 spans highlighted, status «لاقيته في صفحة 1» (screenshot
  attached; the version pill in it reads v140 because the screenshot comes from the local test
  copy, the batch bumps it to v141).
- Same word typed colloquially («المعده»): same jump and highlight.
- A word that is not in the file («كلمةمشموجودة»): «مفيش نتايج في الملف ده» and the previous
  highlight is cleared (0 marks).
- Latin regression: «Cardiac» on sample.pdf still reports «1 نتيجة في الصفحة 1 · 1/4» with one
  highlighted span.
- Scanned pages still have no text layer to mark; there the search keeps its old behaviour
  (jump only), which is expected.

## v140 — 2026-12-19 (بيرجعك لنفس المكان اللي وقفت فيه)

### What changed (for the user)
- في القراءة المتصلة، لما تقفل المحاضرة وترجع تفتحها، التطبيق بقى يرجّعك لنفس المكان
  جوه الصفحة — مش لأول الصفحة. قبل كده كان بيفتكر رقم الصفحة بس، فلو كنت واقف في نص
  صفحة 90 (زي ما بيحصل في محاضرة طويلة) كنت بترجع لأول صفحة 90 كل مرة.
- شريط «كمّل» في المكتبة لسه بيقول «وقفت عند صفحة 90»، وفوق كده بقى يفتحك على نفس السطر
  اللي كنت واقف عنده.

### What was wrong (technical)
- The app persists `page:<fileId>` only, and on open it jumps to the top of that page
  (`jumpContinuous`). In continuous mode one page is taller than the viewport, so the reader's
  offset inside the page was lost. Measured on the live v139 build, 390x844, lecture300.pdf:
  scrolled 218 px into page 57, back to the library, reopened → offset 0, page 57.
- Nothing recorded the scroll offset, so there was no value to restore.

### Fix
- New `resume-offset.js`: on scroll (throttled to one write per 500 ms) it stores
  `resume:<fileName>` = `{page, frac}` where `frac` is the reader's offset inside that page as a
  fraction of the page height. When a file opens, a one-shot restore waits for the reader to be in
  continuous mode with that page laid out, then scrolls the viewport by `(page top - viewport top)
  + frac × page height`. It only fires when the app's current page equals the saved page, so an
  explicit jump (page field, scrubber, bookmark) is never overridden.
- Registered in `file-guard.js` and added to the service worker precache.

### Verified (local build, same bytes as the batch)
- 390x844: scrolled 273 px into page 90, left to the library, reopened → page 90, offset 273 px,
  `resume:lecture300.pdf = {page: 90, frac: 0.5}`.
- 800x1280 (tablet): offset 563 px before, 563 px after reopening.
- Jumping to page 200 and reopening lands on page 200 at offset 0 — the old offset does not follow
  him to a different page.
- Single-page mode is untouched (the module does nothing when continuous mode is off).
- No console or page errors in any run.
- Also re-checked this round and found healthy: the side scrubber (drag to 80% → page 240 of 300,
  counter follows), «انتقل لصفحة» in continuous mode (lands with the page exactly at the top),
  bookmarks (add on 121, jump back to 121), zoom persisting across page turns, and dark mode
  including the text sheet (light text on a dark surface).

## v139 — 2026-12-18 (استخراج النص بقى أسرع في المحاضرات المصوّرة)

### What changed (for the user)
- استخراج النص بقى أسرع: الصفحة اللي نصها فوق والباقي ورق فاضي مبقتش تتقرا كاملة، والتطبيق
  بطل يعيد قراءة الصفحة بنسخة محسّنة من غير داعي.
- التطبيق بقى يفتكر لغة المحاضرة: أول مرة يقرا منها بيعرف إنها عربي ولا إنجليزي، وبعد كده
  بيدخل على القراءة على طول. ده بيوفّر حوالي 3.5 ثانية في أول صفحة من كل مرة، يعني محاضرة
  300 صفحة بتوفر دقايق.

### What was wrong (technical)
- `readStrips()` averaged `confidence` over **every** strip, including strips that produced no
  text (a blank strip reports confidence 0). A page whose text fills the top half therefore
  averaged (86 + 71 + 0 + 0) / 4 = 39 and fell under the `conf < 40` escalation threshold, so the
  contrast pass re-read the whole page for nothing. Measured on a 3-page photographed Arabic
  lecture: 18.0 s before, 16.0 s after, with the same text (word recall 129/140 = 92.1% both ways).
- Blank strips were recognised anyway. `stripsOf()` now samples every 16th pixel and drops a strip
  when under 0.15% of the samples are darker than 190 — cheap and safe, and it keeps the page's
  white areas out of the recognition queue.
- The ara/eng decision lived only in memory (`langPick`), so every new session re-ran the probe
  (two extra strip recognitions plus a worker reinitialise). It is now persisted as
  `ocrLang:<fileId>` and swept with the other per-file keys when a file is deleted.
  Measured: same page, first run 8.97 s, after a reload 5.42 s, identical 907 characters.

### Verified (local build, same bytes as the batch, 390x844, no console errors)
- 3-page photographed Arabic lecture (tilted 3.5°, uneven light, JPEG noise): «3 صفحة جديدة» in
  16.0 s, texts 907/922/920 characters, 129/140 ground-truth words found (92.1%) — unchanged from
  before the change, so nothing was traded for the speed.
- Single page after a reload: 5.42 s instead of 8.97 s, same 907 characters, and
  `ocrLang:<id>=ara` is stored once.
- Scan deck (flat 300-dpi scan) still reads «3 صفحة جديدة» with the same text as v138.

## v138 — 2026-12-18 (البحث العربي بيلاقي الكلمة زي ما بتتكتب على الموبايل)

### What changed (for the user)
- البحث بقى يلاقي الكلمة مهما كتبتها بالطريقة الدارجة: «معده» بتلاقي «المعدة»، و«الغذائيه»
  بتلاقي «الغذائية»، و«مسئول» و«مسؤول» زي بعض، وكذلك «الهضمي» و«الهضمى». قبل كده كان
  بيرجّع «مفيش نتايج» على كلمة موجودة في الصفحة فعلاً، لمجرد إن الحرف الأخير مكتوب ه
  بدل ة أو ئ بدل ي.

### What was wrong (technical)
- `library-search.js` `norm()` folded `أ إ آ` → `ا`, `ى` → `ي`, removed tashkeel and tatweel,
  but left `ة`, `ؤ`, `ئ` and standalone `ء` alone. Measured on the live v137 build with a 3-page
  Arabic scan whose OCR text contains «المعدة» and «الغذائية»:
  «المعدة» → «لاقيته في صفحة 1», «المعده» → «مفيش نتايج في الملف ده»;
  «الغذائية» → found, «الغذائيه» → «مفيش نتايج». Same for the library-wide search.
- This hits him directly: the phone keyboard makes «ه» the default habit for «ة», and Arabic
  OCR output itself is inconsistent about «ة/ه» and «ئ/ي».

### Fix
- `norm()` now also folds `ة` → `ه`, `ؤ` → `و`, `ئ` → `ي`, drops standalone `ء`, and folds `ٱ`
  with the other alef forms. `flat()`, `reduce()`, `matchExact()` and `matchFuzzy()` all sit on
  top of `norm()`, so the in-file search («بحث / Find» on an Arabic page) and the library-wide
  search («بحث في المكتبة») both pick it up with no other change.

### Verified (local build, same bytes as the batch, 390x844)
- In-file search on the OCR'd Arabic scan, before → after: «المعده» «مفيش نتايج» → «لاقيته في صفحة 1»;
  «الغذائيه» «مفيش نتايج» → «لاقيته في صفحة 1». All of «الهضمي / الهضمى / المعدة / المعده /
  الأعراض / الاعراض / الغذائية / الغذائيه / امتصاص» now hit page 1.
- No false positives: «زززززز», «حاجة مش موجودة» and «مسؤول» (a word not in the text) still
  return «مفيش نتايج».
- Library-wide search: «معده», «المعده» and «الغذائيه» each return the three pages of the scan.
- Latin search untouched: «Cardiac» on sample.pdf still reports «1 نتيجة في الصفحة 1 · 1/4» with
  one highlighted span.
- No console or page errors.

## v137 — 2026-12-18 (افتح المحاضرة من برّه التطبيق)

### What changed (for the user)
- (سطح المكتب بس) بقى ينفع تفتح المحاضرة من برّه التطبيق على الكمبيوتر: من مدير الملفات
  أو «افتح بواسطة» تختار sha3rawy، والملف يدخل المكتبة ويتفتح على طول، PDF أو pptx.
  ملاحظة مهمة: Chrome على أندرويد مش بيدعم الخاصية دي خالص (File Handling API)، فالتطبيق
  على الموبايل زي ما هو — الاستيراد من «＋ PDF» هو الطريق. الكود موجود ومش بيأذي حاجة.

### What was wrong (technical)
- `sha3rawy.webmanifest` had no `file_handlers`, so Android never offered the installed app in
  the «افتح بواسطة» list for a .pdf or .pptx.
- Nothing in the app listened to `launchQueue`, so even with the manifest declared the launched
  file would have been ignored.
- The only import path was the hidden `#file` input plus «＋ PDF».

### Fix
- `sha3rawy.webmanifest`: added `file_handlers` with `action: "./sha3rawy-4.0.html"` accepting
  `application/pdf` (.pdf) and the PowerPoint presentation type (.pptx).
- New `open-with.js`: registers a `launchQueue` consumer, waits for the app to finish booting
  (`#boot` hidden, up to 30 s) so a cold launch does not lose the file, then hands each file to
  the same import path the app already uses (a `DataTransfer` on `#file` plus a `change` event,
  the same route `compress.js` and `photo-to-pdf.js` use). Everything else — storing in IndexedDB,
  opening in the reader, slides rendering — is the existing code, untouched.
- `file-guard.js` loads the new module last, and `sha3rawy-sw.js` precaches it.

### Verified (local build, same bytes as the batch, 390x844)
- Manifest parses and declares one handler for both types.
- The consumer registers on load, and a simulated cold launch (file handed over 30 ms after
  registration, before the app finished booting) still opened it: scan-ar3.pdf, 1/3, 1 library
  card, in 2.0 s.
- PDF launch: sample.pdf imported and opened 1/8, 1 card.
- PPTX launch while a PDF was open: deck-smartart.pptx imported and opened 1/8 with its text
  extracted, 2 cards.
- The `launchQueue` consumer path itself: scan-ar3.pdf imported and opened 1/3, 3 cards.
- No console or page errors in any of the four runs.

### Caveat (corrected 2026-12-18)
The File Handling API is **desktop-only**: caniuse lists Chrome for Android as not supported, and
Chrome for Android does not register `file_handlers` for installed PWAs at all. So this changes
nothing on his phone; the «＋ PDF» import stays the phone route. The manifest entry and
`open-with.js` are kept because they are correct on desktop and inert elsewhere. The real Android
route for «open with» is a Trusted Web Activity / Bubblewrap shell, which belongs to the Play Store
work, not to this web app.

## v136 — 2026-12-18 (رسائل التطبيق بقت تبان، وتنضيف التخزين)

### What changed (for the user)
- شريط الرسائل (اللي بيقول «خلص الـOCR — راجع النص»، «اتحفظ: … من 0.97 ميجا لـ0.08 ميجا»،
  رسائل الأخطاء) بقى ثابت فوق شريط الأدوات، فبيبان وانت متحرك في نص المحاضرة. قبل كده كان
  بيمشي مع الصفحة ويطلع بره الشاشة، فمكنتش بتشوف أي رسالة غير وانت في أول المستند.
- التطبيق بينضّف نفسه: لما تحذف محاضرة من المكتبة، نص الـOCR والتظليل والقلم والملاحظات
  وعلامة القراءة بتاعتها بيتشالوا معاها. قبل كده كانوا بيفضلوا في التخزين للأبد، وبعد كام
  محاضرة التخزين كان بيمتلي وحفظ نص الـOCR بيفشل في صمت.
- لو التخزين امتلى فعلاً، التطبيق بينضّف الملفات القديمة ويجرب يحفظ تاني بدل ما يفشل على طول.

### What was wrong (technical)
- `theme.css` had `#status:not(:empty){bottom:auto!important;top:auto!important}` on top of the
  base rule's `position:absolute;bottom:112px`, so the status element kept its static position
  inside `#reader` and scrolled with the document. Measured on the live v135 build: rect top -54 /
  bottom -37 with the reader scrolled, and 0-17 px on a fresh page (under the header). Every
  message the app writes to `#status` — OCR results, compress results, errors — was unreadable
  while reading in continuous mode, which is the default mode.
- Nothing ever removed per-file localStorage keys (`ocr:<id>:<page>`, `ann:<id>`, `ink:<id>:<page>`,
  `note:<id>:<page>`, `page:<id>`, `ocrOffered:<id>`) when the file was deleted from the library.
  A 300-page scan writes roughly 600 KB of OCR text, so a handful of deleted lectures could fill
  the 5 MB quota and make `put()` fail silently — the text would be read but never saved, and
  search would never find it.
- `put()` reported a quota failure into the same invisible status line, so there was no way to
  notice it.

### Fix
- `theme.css`: `#status:not(:empty)` is now `position:fixed`, `left/right:8px`,
  `bottom:calc(204px + env(safe-area-inset-bottom))`, `z-index:9`, with a readable pill style
  (blur, rounded, shadow) and `max-height:64px`. 204 px clears both toolbar rows (measured page
  bar 146-198 px from the bottom, ink bar 0-112 px) on 390x844 and 800x1280.
- `ocr.js`: new `sweepOrphans()` reads every file id from IndexedDB and removes any owned
  localStorage key whose id no longer exists. It bails out without deleting anything if IndexedDB
  cannot be read, but does sweep when the library is genuinely empty. It runs once 5 s after the
  app starts, 2.5 s after a «حذف» click, and before retrying a failed write.
- `put()` now catches a write failure, sweeps the orphans and retries once before showing the
  «الذاكرة مليانة» message.

### Verified (local build, same bytes as the batch)
- Status line, 390x844 with the reader scrolled: fixed rect 611-640 px, inside the viewport, no
  overlap with either toolbar row; 800x1280: 1047-1076 px, same. Screenshot attached.
- Orphan sweep: six fake keys for a file that is not in the library (`ocr:`, `ann:`, `ink:`,
  `note:`, `page:`, `ocrOffered:`) removed in one call, the three real keys of the open file kept.
  Also removed 5 s after a reload.
- Delete flow: deleted the only file from the library with the confirm card, and all its keys were
  gone within 5 s (`keys: []`, library empty).
- Quota path: forced the first `ocr:` write to throw (QuotaExceededError), then ran OCR. The sweep
  removed the orphan, the retry wrote the page text, and the status stayed «خلص الـOCR — راجع النص»
  instead of the storage-full message.
- OCR itself unchanged: single page 768 characters in 7.5 s, no console errors.

## v135 — 2026-12-17 (الشاشة مبتقفلش وسط استخراج النص)

### What changed (for the user)
- طول ما استخراج النص شغال، شاشة الموبايل مش بتقفل لوحدها. قبل كده لو الشاشة قفلت وسط
  «كل الصفحات» المتصفح كان بيوقف الشغل في نص صفحة، وعلى محاضرة 300 صفحة (ربع ساعة تقريباً)
  ده كان بيلخبط الشغل. لما تقف بنفسك أو الشغل يخلص، الشاشة بترجع تقفل عادي.
- لو دوست «إيقاف» في نص صفحة واحدة، الرسالة بقت «وقفت — الصفحة دي ما اتقرتش» بدل
  «مفيش نص واضح في الصفحة دي» اللي كانت بتخليك تفتكر إن الصفحة مفيهاش نص.
- الشريط العائم اللي بيقول «بقرا الصفحة» بقى يختفي أول ما الصفحة تخلص. قبل كده كان بيفضل
  على الشاشة بزرار «إيقاف» حتى بعد ما الشغل يخلص، فكان شكله إن الـOCR لسه شغال.

### What was wrong (technical)
- Nothing held the screen awake during a job. Chrome on Android throttles and then suspends timers
  when the screen turns off, so a `runAll()` job died mid-strip: the reader came back to a page with
  no text and no explanation. Measured: `navigator.wakeLock` is available in the app's context but
  was never requested.
- `run()` printed «مفيش نص واضح في الصفحة دي» for two different outcomes: an empty page and a run
  the user stopped. After the v134 change that no longer saves a partial page, a stopped run looked
  exactly like an empty page.

### Fix
- `keepAwake(on)` wraps `navigator.wakeLock.request('screen')`; `run()` and `runAll()` take the lock
  after the job starts and release it in `finally`. A `visibilitychange` listener re-takes the lock
  when the app comes back to the foreground while a job is still busy. No wake lock API, no problem:
  every call is inside a try/catch and the job runs as before.
- `readStrips()` already reported `stopped`; `ocrCurrent()` now records it in `lastStopped`, and
  `run()` prints «وقفت — الصفحة دي ما اتقرتش» when it was set.
- `run()`'s `finally` never called `updatePill()`, while `runAll()`'s did. Measured after a finished
  single-page run: `__ocrBusy` false but `#ocrPill` still on screen at 701–752 px showing
  «بقرا الصفحة · إيقاف». It now calls `updatePill()` in `finally`, so the pill goes when the job ends.
- `window.__sha3rawyOcr` gained `busy()` and `awake()` so the lock can be verified.

### Verified (local build, same code as the batch)
- 390x844: single page → «خلص الـOCR — راجع النص», 768 characters in 6.0 s, lock held during the run
  (`awake()` true) and released afterwards.
- Press «إيقاف» mid-page → «وقفت — الصفحة دي ما اتقرتش», nothing written for that page, lock released.
- «كل الصفحات» on the 3-page Arabic scan → «2 صفحة جديدة، و1 كانت جاهزة» in 6.0 s, three texts saved,
  lock held during the job and released at the end.
- 800x1280: single page → 915 characters in 8.0 s, no console errors.
- After a finished single-page run the floating pill is gone (`#ocrPill` null, `__ocrBusy` false).

## v134 — 2026-12-17 (استخراج النص بيكمّل من مكانه)

### What changed (for the user)
- «كل الصفحات» في استخراج النص بقى يكمّل من مكانه: الصفحات اللي اتقرت قبل كده مش بتتعاد،
  والصفحات اللي فيها نص أصلي في الملف بتتخطى. لو المحاضرة 300 صفحة واتقرا منهم 200، الضغط
  تاني بيقرا الـ100 الباقيين بس، وبالنهاية يقولك كام صفحة جديدة وكام كانت جاهزة.
- لو كل الصفحات عندها نص بالفعل، بيسألك الأول: «تعيد القراءة من الأول؟» بدل ما يبدأ من غير ما تعرف.
- لو دوست «إيقاف» في نص صفحة، النص الناقص مش بيتحفظ باسم الصفحة، فالصفحة دي بتتعاد المرة الجاية
  بدل ما تفضل نصها ناقص للأبد.

### What was wrong (technical)
- `runAll()` looped `for (let pg = 1; pg <= total; pg++)` with no check of what was already done, so
  every run restarted at page 1 and re-read every page. On a 300-page scan at ~5 s/page that is
  ~25 minutes of repeated work after any interruption (screen lock, leaving the reader, a stray tap).
- `readStrips()` broke out of its strip loop on `__ocrStop` and `ocrCurrent()` then saved the partial
  text as that page's OCR text, so an interrupted page looked finished and search read half a page.
- Pages that already carry a text layer were OCR'd anyway, which is pure waste on mixed PDFs.

### Fix
- New `pagesWithOcr()` collects pages that already have saved OCR text (localStorage
  `ocr:<fileId>:<page>`) and the run only queues the rest.
- New `hasNativeText(pg)` skips pages with more than 40 characters of real text layer, counted
  lazily per page so a 300-page file does not get an upfront sweep.
- When the queue is empty the run asks through `__sha3rawyConfirm` before re-reading everything, and
  says «مفيش صفحات محتاجة قراءة» if the answer is no.
- `readStrips()` now returns `stopped`, and `ocrCurrent()` returns without saving when a page was
  interrupted mid-strip.
- The final status reports both numbers: «خلص الـOCR — N صفحة جديدة، وM كانت جاهزة».

### Verified (local build, same code as the batch)
- 3-page Arabic scan, first run: «3 صفحة جديدة» in 14.0 s. Deleted one page's text, ran again:
  «1 صفحة جديدة، و2 كانت جاهزة» in 5.0 s.
- Second run with nothing left: confirm card «كل الصفحات عندها نص بالفعل. تعيد القراءة من الأول؟»;
  cancel gives «مفيش صفحات محتاجة قراءة — كله اتقرا قبل كده».
- 8-page digital PDF: «1 صفحة جديدة، و7 كانت جاهزة» in 3.0 s (page 8 has only 31 characters of real
  text, so it was read; pages with a proper text layer were skipped).
- Stop test on a 20-page scan: pressed «إيقاف» while page 1 was still being read → «وقفت — خلصت 0
  صفحة» and no key was written for that page.
- Single-page OCR unchanged: Arabic 915 chars, English 1061 chars, at 390x844 and at 800x1280.

## v133 — 2026-12-16 (استخراج النص من الصفحات الممسوحة بقى يشتغل)

### What changed (for the user)
- «استخراج النص بالـOCR» بقى يقرا الصفحة الممسوحة من الملف نفسه بجودة أعلى بكتير، مش من صورة
  الشاشة الصغيرة. الصفحات اللي كانت بترجّع «مفيش نص واضح في الصفحة دي» بقت تطلع نص فعلاً.
- الكتب الممسوحة بخط صغير بقت تطلع نص أنضف: كلمات كانت بتطلع غلط (الغم بدل الفم، الفليظة بدل
  الغليظة) بقت صح.
- صفحة إنجليزي ممسوحة بقت تتقرا إنجليزي. قبل كده المحرّك كان بيشتغل عربي على طول، فالنتيجة
  كانت تخرج فاضية أو حروف ملهاش معنى.
- زرار «إيقاف» بيوقف في نص الشغل، والنسبة اللي بتظهر بقت نسبة الصفحة كلها مش الشريحة.

### What was wrong (technical)
- `ocr.js` fed the engine the on-screen canvas: `#continuousPages .cp[data-page=N] canvas` at
  390x844 is 772x1093 px, i.e. the page at ~65% of its real text size. Measured on the live build
  with a 300-dpi English scan (`scan20heavy.pdf`, 2480x3508 per page): status «مفيش نص واضح في
  الصفحة دي», 0 characters. The same page renders 1193 characters from four 2400 px strips.
- `cp.querySelector('canvas')` also returned the pen layer (`#inkX`, a transparent canvas that
  sits at the browser default 300x150 until the page paints), so OCR sometimes read a blank canvas.
- A single `worker.recognize()` of a full 2400x3396 page returns an empty string in tesseract.js 5
  (measured: 0 chars, 1.2 s), while the same page read as four 2400x849 strips returns 1193 chars
  in 2.0 s. Large inputs fail silently instead of erroring.
- `pickLang()` returned `ara` for any page with no text layer, and the English retry only ran when
  both scripts counted under 12 characters, so an English scan could never recover.

### Fix
- `ocr.js` now renders the page itself from the stored PDF (`pdfjsLib`, cached document per file)
  at 2200 px wide and reads it as horizontal strips of ~900 px, joining the text. Falls back to the
  on-screen canvas when the render is not possible (PPTX, offline).
- Canvas pick skips `#inkX` and takes the largest painted canvas.
- Language probe: for a page with no text layer the first strip is read once with `ara` and once
  with `eng`, and the file continues in whichever script yields more letters; the answer is cached
  per file so the probe runs once, not per page.
- Escalation to the contrast / local-threshold passes now triggers on confidence under 40 or fewer
  than 20 known letters, instead of 62, which cut a page from 3 passes to 1.
- Progress percent is computed across strips (`job.i`/`job.n`) so the status line does not restart
  at every strip.

### Verified
- Live build before: English 300-dpi scan page 1 → «مفيش نص واضح في الصفحة دي», 0 chars.
- Fixed build: same page → 1061 chars in 8.0 s at 390x844.
- Fixed build: Arabic book scan (2480x3508, 19 px text) → 915 chars at 390x844 and at 800x1280;
  «الفم / المرئ / الغليظة / الغذائية» correct (live build read them as «الغم / المرى / الفليظة /
  الفذائية»).
- «كل الصفحات» on a 3-page Arabic scan: 3 pages in 14 s, 3 texts saved, reader back on page 1
  with its text restored, JS heap 11 MB.

## v132 — 2026-12-16 (القراءة بصوت عالي: صوت عربي صح، وإيقاع مفهوم)

### What changed (for the user)
- زرار «القراءة بصوت عالي» بقى ظاهر في شريط القارئ. قبل كده كان مدفون جوه ورقة «...» —
  اللي بيدوّر عليه مش بيلاقيه، واللي بيلاقيه بيسمع نطق غلط.
- التطبيق بقى يختار صوت عربي مصري (ar-EG) لو موجود، وبعده سعودي، وبعده أي صوت عربي،
  وبيبعت كل جملة للصوت اللي يناسبها. لو الجهاز مفيهوش صوت عربي خالص، بيقولك بصراحة إن
  القراءة بالعربي محتاجة صوت عربي وإزاي تثبّته، ومش بيقرا العربي بصوت إنجليزي.
- الإيقاع: الجمل الطويلة بتتقسم عند الفاصلة والفاصلة المنقوطة، وسطور الأرقام لوحدها (رقم
  الصفحة) مش بتتقرا، والمصطلح الإنجليزي اللي في نص جملة عربية بيتقرا بصوت إنجليزي لوحده.
- سرعة القراءة العربية 0.92 (أهدى شوية عشان الحروف تبان) والإنجليزي 1.

### What was wrong (technical)
- `read-aloud.js` inserted its button into `.readerhead`, and `ui.js` sweeps every header button
  that is not in `HEAD` into `#uiHeadRest`, which is `display:none`. Measured on the live build:
  `#raBtn` was 0x0 px at 390x844 and 800x1280, reachable only through the header «...» sheet.
- `voiceFor()` called `speechSynthesis.getVoices()` directly. On Chrome/Android that returns an
  empty list until `voiceschanged` fires, so the first read had no voice and the browser used its
  default (usually English) to read Arabic text. With no Arabic voice at all the code still spoke,
  producing exactly the mangled pronunciation he reported, on every device.
- `u.rate = 1` for every language, and sentences were split only on `. ! ? ؟`, so a 400-character
  Arabic sentence went to the engine as one utterance.

### Fix
- `ui.js`: `HEAD` now includes `raBtn`, so the read-aloud button sits in the visible header row.
- `read-aloud.js`:
  - `loadVoices()` waits for `voiceschanged` (up to 1.2 s) instead of trusting the first empty list.
  - `pickAr()` prefers a voice named Egypt/مصر or `ar-EG`, then `ar-SA`, then any `ar`; `pickEn()`
    prefers `en-US`/`en-GB`. No Arabic voice means a clear message and no speaking.
  - `sentences()` + `splitLong()` + `splitMixed()`: split on `.!?؟` and on `، ؛ :` past 180 chars,
    hard-wrap anything longer at spaces, drop numbers-only lines, and pull English runs (2+ words,
    or one long unparenthesised word) out of Arabic sentences so they are read by the English voice.
  - Rate 0.92 for Arabic, 1 for English; pitch 1.
  - An 8 s `synth.resume()` keep-alive (Chrome stops long reads) and a silent unlock utterance on
    the tap (iOS needs the engine started inside the gesture).
- Also in this batch, from the last round's open note: `translate-fix.js` now asks the in-app consent
  card once before any text goes to the translation service; measured zero network requests before
  consent, and the flag is remembered with the app's own `translationConsent` key.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v132`; `update-prompt.js` PAGE_VERSION 132.

### Verified (headless Chrome, 390x844 and 800x1280)
- read-aloud button now 32 px wide and tappable in the header at both sizes (was 0x0)
- with no Arabic voice in the browser: Arabic page -> nothing spoken, message
  «مفيش صوت عربي على الجهاز ده…»; English page -> speaks sentence by sentence with lang en-US, rate 1
- with a mocked ar-EG voice: Arabic utterance speaks with lang ar-EG and rate 0.92
- voice picker unit checks: [en,ar,ar-SA,ar-EG] -> ar-EG; [en,ar,ar-SA] -> ar-SA; [en,ar] -> ar; [en] -> null
- segmentation: a 300-character mixed Arabic/English paragraph became 4 pieces, longest 86 chars,
  with «CXR and CBC» split out for the English voice and a parenthesised single word left in place
- translate consent: card appears first, zero requests to mymemory/googleapis until accepted, then
  the request goes out and the third attempt asks nothing
- console clean at both sizes

## v131 — 2026-12-13 (تأكيد الحذف والمسح جوه التطبيق بدل نافذة المتصفح)

### What changed (for the user)
- «مسح الصفحة»، «حذف الملف»، «حذف المصطلح»، واستعادة النسخ: التأكيد بقى كارت جوه التطبيق
  بنفس شكل باقي الشاشات، بدل نافذة المتصفح الرمادية. في التطبيق المثبّت على الشاشة (standalone)
  نوافذ المتصفح دي مش بتظهر أصلاً، فالأزرار دي كانت بتسكت من غير ما تعمل حاجة.

### What was wrong (technical)
Seven destructive or consent actions called `window.confirm()`. In a standalone PWA (iOS in
particular) `confirm` is not shown and returns false, so «مسح الصفحة» and «حذف الملف» did nothing
there; in a browser tab it dropped a native grey dialog into a designed interface.

### Fix
- New `confirm-sheet.js` exposes `window.__sha3rawyConfirm(message, okLabel, {safe})`, a promise-based
  in-app card (dark-mode aware, Escape and backdrop tap cancel, focus returned to the previous element).
- Replaced every `confirm()` call: clear page, delete file, delete extra file, delete saved term,
  the three restore flows (marked `safe` so the confirm button is blue, not red) and the two
  MyMemory translation consents.
- `file-guard.js` loads the module and `sha3rawy-sw.js` precaches it.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v131`; `update-prompt.js` PAGE_VERSION 131.

### Verified (headless Chrome, 390x844 and 800x1280)
- clear page: tapping «مسح» in the المزيد sheet opens the card «مسح كل الكتابة من الصفحة الحالية؟»
  with «امسح» / «إلغاء»; cancel keeps the strokes, confirm clears them and the status reads
  «اتمسحت الصفحة»
- delete file: card «حذف الملف من المكتبة؟»; cancel leaves the file, confirm removes it (1 -> 0 files)
  at both phone and tablet sizes
- the helper itself: resolves true/false correctly and closes on cancel
- the المزيد sheet buttons fire (undo «مفيش خطوة ترجعها», eraser «الممحاة: امسح على الجزء اللي عايزه بس»,
  redo «مفيش حاجة ترجعها»), so the old dead-button bug stays fixed
- console clean; no other reader behaviour touched

## v130 — 2026-12-13 (مراجعة القارئ: بطاقة الـOCR ما بقتش تطلع وسط التكبير)

### What changed (for the user)
- بطاقة الـOCR ما بقتش تطلع وانت لسه بتكبّر بإصبعين أو وانت فاتح مساعد المذاكرة. قبل كده كانت
  بتظهر فوق صوابعك في نص الحركة. دلوقتي بتستنى لحد ما تسيب الصفحة أو تقفل اللوحة وبعدين تطلع.
- مراجعة كاملة للقارئ على تابلت: الفتح والسحب والتكبير، والذاكرة، ومكان القراءة. كل حاجة اتقاست
  والنتايج تحت.

### What was wrong (technical)
`offerForScanned()` showed its card 1.6 s after a scanned file opened, with no regard for what the
reader was doing. Measured on the live build with a held two-finger pinch: the card appeared while
the gesture was still running (`#ocrOffer` present and `#pinchGhost` present at the same time).

### Fix
- The shell now marks `body.pinching` for the duration of a pinch gesture (added on pinch start,
  removed on touchend and touchcancel).
- `showOffer()` refuses to show while `body.pinching`, while a pinch ghost exists, while the study
  panel is open (`body.tools`) or while another OCR chooser is up; it retries every 500 ms up to 40
  times and gives up quietly after that (the OCR chip is still there).
- `syncChip()` also stays out of the way during a gesture.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v130`; `update-prompt.js` PAGE_VERSION 130.

### Care pass measurements (headless Chrome, tablet 800x1280 dpr 2, live build v129 for the "before" numbers)
Big scanned lecture (120 pages, 15.3 MB of scanned page images):
- controls ready 385 ms, first page painted 409 ms
- memory 55 MB at open, 45 MB after four pinches, 38 MB after jumping to page 120 (no growth)
- four pinches back to back: 59.6 fps, p95 16.7 ms, longest frame 50 ms, zero frames over 50 ms
300-page text lecture, long session:
- 69 MB at open, 82 MB after twelve page jumps, 48 MB after six pinches, 48 MB after further jumps
- six pinches back to back: 59.5 fps, p95 16.7 ms, longest frame 33.5 ms, zero frames over 50 ms
- scrolling: 60 fps, longest frame 16.8 ms
Reading position:
- page 240 -> full page reload -> continue strip «وقفت عند صفحة 240» -> reopening lands on 240
- page 90 -> background the tab and come back -> same page and same scroll offset (100,965 px), no loss
- page 150 -> pinch to 2.2x -> back to the library -> reopen -> still 150
Rotation: portrait -> landscape -> portrait keeps the page and the zoom (796 -> 2297 -> 1433 px wide)
Scrubber: dragging the rail to 70% lands on page 208 of 300
Other reader paths re-checked on the same build: search finds a marker and jumps (page 287), bookmark
appears in the list as «صفحة 77», +/Fit buttons zoom and reset, the tool bar buttons are all present.
OCR card after the fix: does not appear during a held pinch, appears about a second after release;
does not appear while the study panel is open, appears after closing it.

## v129 — 2026-12-12 (شارة النسخة بقت تقول النسخة الشغالة فعلاً)

### What changed (for the user)
- شارة النسخة تحت على اليمين بقت تقول النسخة اللي شغالة على جهازه فعلاً، ومش بتكتب رقم نسخة
  لسه ما نزلتش. قبل كده لما يكون فيه تحديث مستني، كانت بتكتب الرقم اللي بعده (v129 مثلاً) وهو
  لسه على v128.
- لو فيه تحديث جاهز، بيطلع شريط صغير لوحده: «فيه تحديث جاهز — اضغط للتحديث» — من غير رقم نسخة،
  عشان رقم النسخة يفضل في مكان واحد بس.
- لو رجع للتطبيق من تاب تاني أو من الخلفية، الشارة بتعيد القراءة على طول بدل ما تفضل قديمة.

### What was wrong (technical)
`start()` called `showUpdate(PAGE_VERSION + 1)` whenever a service worker was waiting, so the page
running v128 advertised v129, a version that had never been published. The number was invented in
the UI, not read from the deployed worker.

### Fix
- `showUpdate(v)` became `showHint()`: fixed text «فيه تحديث جاهز — اضغط للتحديث», no version number.
- The waiting-worker path now calls `check()`, which fetches the deployed `sha3rawy-sw.js` with
  `cache: 'no-store'` and compares its real version to `PAGE_VERSION`. No fetch, no hint.
- The chip still prints `PAGE_VERSION` (the running build) and its tap now reports
  «أحدث نسخة مثبّتة على جهازك (vN)», or «مش قادر أتأكد من النسخة دلوقتي» when the fetch fails
  instead of claiming it is up to date.
- `check()` also runs on `focus` and `pageshow`, so a tab that comes back re-reads the version.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v129`; `update-prompt.js` PAGE_VERSION 129.

### Verified (local server, three states, headless Chrome at 390x844)
| state | pill | hint bar |
|---|---|---|
| running the newest build (v129) | «v129» | hidden |
| a newer worker waiting (v130 installed, page still v129) | «v129» | «فيه تحديث جاهز — اضغط للتحديث» |
| just after pressing the hint and reloading | «v130» | hidden |
Also: long-press on the pill still opens the frame meter, and a plain tap reports
«أحدث نسخة مثبّتة على جهازك (v129)».

## v128 — 2026-12-12 (سؤال الـOCR بقى بيظهر مرة واحدة ومش بيقفل الشاشة)

### What changed (for the user)
- أول ما يفتح محاضرة مصوّرة (صور من غير نص) كان بيطلع له سؤال الـOCR على الشاشة كلها بحجاب أسود،
  وأي لمسة على الصفحة مكانت بتعمل حاجة لحد ما يجاوب. دلوقتي بقى بطاقة صغيرة فوق شريط الأدوات،
  الصفحة تحتها شغالة عادي — يقرا ويكبّر ويسحب زي ما هو.
- السؤال بيظهر مرة واحدة لكل ملف، وبيتذكر الجواب. لو سابه من غير جواب بيقفل لوحده بعد 12 ثانية
  وما بيرجعش تاني لنفس الملف.
- بعد كده فيه شارة صغيرة «OCR» تحت على الشمال، تفضل موجودة طول ما الصفحة اللي قدامه من غير نص،
  والضغط عليها بيرجّع نفس البطاقة (صفحة واحدة / كل الصفحات). الشارة بتختفي أول ما الصفحة يبقى ليها نص.

### What was wrong (technical)
`offerForScanned()` in ocr.js built a fixed overlay with `inset:0`, a dimmed backdrop and z-index 126,
so for the first seconds of every scanned lecture the whole reader was covered and every touch went
to the overlay (a pinch started there did nothing). The "asked once per file" memory already worked
(`ocrOffered:<id>` in localStorage) but `offeredFor` was only cleared when the overlay was still on
screen, so after dismissing it the same session never re-evaluated and there was no way back to OCR
except the small toolbar button.

### Fix
- The offer is now a compact card: `inset-inline:8px; bottom:120px; max-width:420px`, no backdrop, no
  full-screen element, so touches anywhere else reach the reader. Measured 420x85 px on a tablet and
  374x102 px on a phone.
- The card auto-dismisses after 12 s and records the answer per file.
- `watchLeave()` now clears `offeredFor` whenever the reader is left, so reopening a file re-checks it.
- New `#ocrChip`: appears bottom-left only while reading a file that has no text layer on the current
  page, the file's question was already answered, and OCR has not run for that page yet. Tapping it
  reopens the same card.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v128`; `update-prompt.js` PAGE_VERSION 128.

### Verified (headless Chrome)
- tablet 800x1280: card 420x85 at the bottom, reader interactive while it is up (pinch 796 -> 1221 px),
  x closes it and the OCR chip appears, reopening the file shows no card and the chip, chip tap brings
  the card back
- phone 390x844: card 374x102, same flow, auto-hide after 12 s confirmed
- console clean in every run; nothing else in the reader changed

## v127 — 2026-12-12 (التكبير بإصبعين بقى ناعم مش بيعلّق)

### What changed (for the user)
- التكبير بإصبعين بقى ناعم: بدل ما كان بيعلّق ويسيب إطارات واقفة، الحركة بقت بتمشي مع صوابعك
  من أول لحظة، والصفحة بتظهر بمقاسها الجديد في أقل من عُشر ثانية على الملفات العادية.
- التطبيق بقى يقبل التكبير وهو لسه بيرسم الصفحة؛ قبل كده كان بيرفض الحركة خالص في الوقت ده.
- الصفحات القديمة ما بقتش تترسم كلها من الأول مع كل تكبير: بس اللي على الشاشة.
- عدّاد إطارات مخفي: اضغط مطوّل على شارة النسخة (v…) فيظهر عدّاد صغير (fps / أطول إطار / الذاكرة /
  عدد الصفحات)، واضغط مطوّل تاني يقفل. عشان نقدر نقرا أرقام من جهازه هو.

### What was wrong (technical)
The pinch preview applied `transform: scale()` to `#continuousPages`, i.e. the whole continuous
reader: 340,323 px tall on a 300-page lecture, 826,942 px after zooming in, with every rendered page
canvas inside it. On a heavy scanned file that produced a 216-250 ms frame mid-gesture (measured), so
the gesture visibly stalled. The commit then called `startContinuous()`, which tore the reader down
and rebuilt all slots at the new scale, taking 151-556 ms before the page was back. `touchstart` also
bailed out while the reader was busy (`busy || zoomSettling`), so a pinch started during a render was
dropped entirely.

### Fix
- During the gesture the app now scales one snapshot bitmap of the visible area (`ghostSnapshot()`),
  drawn from the visible page canvases into a single fixed canvas; the real reader is hidden for the
  duration. One bitmap transform per frame instead of re-rastering a huge layer.
- `touchstart` no longer refuses while a render is in flight: the preview follows the fingers from
  the first frame, and the commit is queued (`zoomQueue`) so a second pinch is never dropped.
- `rescaleContinuous()` replaces the full rebuild: it resizes the existing slots, re-anchors with
  layout offsets, and re-renders only the slots on screen. The ghost stays up until the anchor page
  is painted, so there is never a blank frame.
- `loadSlot()` / `unloadSlot()` extracted so the IntersectionObserver and the rescale share one path.
- New `frame-meter.js`: a hidden fps/worst-frame/memory/canvas-count pill, toggled by a 650 ms
  long-press on the version chip (a normal tap still does the version check).
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v127`; `update-prompt.js` PAGE_VERSION 127.

### Measured (headless Chrome, 800x1280 tablet viewport, dpr 2, real two-finger CDP gesture, 4 gestures each)
| file | before: fps / p95 / longest frame / paint | after: fps / p95 / longest frame / paint |
|---|---|---|
| 300-page text lecture | 55-60 / 16.7-33.3 ms / 16.8-50 ms / 128-178 ms | 59-60 / 16.7-16.8 ms / 16.8-33.3 ms / 83-123 ms |
| 40-page scanned lecture | 34-55 / 33-116.7 ms / 50-250 ms / 65-153 ms | 59-60 / 16.7-16.8 ms / 16.8-33.3 ms / 46-112 ms |
| 20-page 300-dpi scan | 35-56 / 33-116.7 ms / 50-217 ms / 151-556 ms | 60 / 16.8 ms / 16.8 ms / 94-173 ms |
The worst single frame during a pinch on a scanned file went from 250 ms to 16.8 ms.

### Verified
- pinch still works in both reader modes at 390 and 800 (continuous 386 -> 808 px, single page 812 -> 1164 px, 798 -> 1224 px, 1221 -> 1871 px)
- ink drawn at zoom 1 stays on the same spot of the page after a 2.2x pinch: stroke bounding box
  0.298/0.247 -> 0.298/0.247 in page-relative coordinates (re-rendered from stored strokes)
- canvas memory still flat on the 300-page file: 73 MB while reading, 88 MB peak during the pinch
  (the snapshot bitmap), 58 MB after; no crash
- phone chrome unchanged at 390/360 (armed-tool chip, bars, panel close button); console clean everywhere

## v126 — 2026-12-12 (مساعد المذاكرة بقى نضيف على الموبايل)

### What changed (for the user)
- لما تفتح «مساعد المذاكرة» على الموبايل، كان شريط السحب اللي على اليمين وشارة النسخة بيظهروا فوق
  اللوحة — الشريط كان بيتغطى على زرار «قاموس». دلوقتي كل أدوات القارئ بتختفي وانت جوه اللوحة.
- كان زرار «× إغلاق» و عنوان «مساعد المذاكرة» مستخبيين ورا شريط العنوان فوق، فمكانش فيه طريقة واضحة
  تقفل بيها اللوحة غير إنك تدوس «...» تاني. دلوقتي الزرار والعنوان ظاهرين تحت الشريط.
- كان فيه مستطيل فاضي رمادي فوق ملاحظة القاموس، بيبان كأن اللوحة ناقصة حاجة. اتشال.

### What was wrong (technical)
- `page-scrubber.js` rail is `position:fixed; z-index:40`, `update-prompt.js` `#upChip` is `z-index:60`,
  and `#assistant` is `z-index:20`, so the reader chrome painted over the panel and the rail's 24 px
  thumb sat on top of the «قاموس» button (a tap there grabbed the scrubber).
- `.readerhead` is `position:relative; z-index:30` and 54 px tall, so on a phone it painted over the
  top of the fixed panel: `#closeTools` sat at y 19-64 and `elementFromPoint` on its centre returned
  the header, i.e. the close button could not be tapped at all.
- `#result` renders as a light pill and had no `:empty` rule, so an empty dictionary result showed as
  a stray grey bar above `#dictNote`.

### Fix
- `body.tools` hides `#psRail`, `#psCount` (page-scrubber.js), `#upChip` (update-prompt.js) and
  `#toolChip` (tool-chip.js); everything comes back when the panel closes.
- `@media(max-width:899px){body.tools #assistant{padding-top:74px}}` pushes the panel's own header
  below the reader header, so «× إغلاق» and the title are visible and tappable.
- `#result:empty{display:none}`.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v126`; `update-prompt.js` PAGE_VERSION 126.

### Verified (headless Chrome, 390x844 dpr 2, 8-page PDF)
- panel open: `#psRail`, `#psCount`, `#upChip` all `display:none`; panel closed: all back
- `#closeTools` now at y 75-120, `elementFromPoint` on its centre returns `closeTools`, and a real
  touch tap on it closes the panel
- `#result` hidden while empty, shows «1 نتيجة في القاموس / التهاب الكبد / hepatitis» after a lookup
- chrome at 390 and 360 unchanged outside the panel; pinch and the armed-tool chip still work; console clean

## v125 — 2026-12-12 (التطبيق كان بيهنج لما تكبّر بإصبعين)

### What changed (for the user)
- التطبيق كان بيقفل الصفحة (شاشة سودة ورسالة من المتصفح) لما تكبّر بإصبعين في محاضرة طويلة على
  تابلت. السبب إن صور الصفحات اللي عدّيتها كانت بتفضل محمّلة في الذاكرة، فالتكبير كان بيطلب
  ذاكرة جديدة والتطبيق يقع. دلوقتي الصفحات البعيدة بتتفضّى أول ما تبعد، والتكبير بقى آمن.

### What was wrong (technical)
In the continuous reader, a page canvas was only released when the IntersectionObserver saw the
slot leave the screen AND `Math.abs(slotPage - page) > 5`. That check used the module `page`, which
is only updated by a 120 ms debounced scroll handler, so at the moment a slot left the screen `page`
was still the old value and the condition was almost never true. Canvases therefore accumulated for
the whole session. Measured on the live v124 build, 8-page lecture PDF, 800x1280 tablet at dpr 2:
open 12 canvases / 60 MB, zoomed 2.2x 10 / 118 MB, after reading all 8 pages **20 / 271 MB**, and the
next two-finger pinch ran with the tab already at 271 MB (its peak). On a tablet that is the renderer
crash in his video.

### Fix
- `sweepSlots()`: releases any slot more than one page from the current page that is also more than
  700 px outside the viewport. It runs right after the scroll handler recomputes `page`, and after
  `restoreAnchor()` re-anchors the view on a zoom or a jump — so it uses the fresh page number.
- `freeCanvases()`: sets `width/height = 0` on the canvases of a released slot before removing them,
  so the backing store is freed immediately instead of waiting for GC. Used by the sweep and by
  `stopContinuous()` (which runs at the start of every zoom rebuild, exactly when old and new
  canvases would otherwise overlap).
- Release window tightened from ±5 pages to ±1.
- `attachInk()` no longer allocates a full-page ink canvas for pages that have no strokes (it still
  creates it for pages that do, so saved ink renders exactly as before).
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v125`; `update-prompt.js` PAGE_VERSION 125.

### Verified (headless Chrome, 800x1280 tablet viewport, dpr 2, 8-page lecture PDF)
- open 8 canvases / 38 MB, zoomed 2.2x 7 / 72 MB, after reading all 8 pages 6 / **57 MB**, pinch peak 57 MB
- drawing with the pen on an empty page still works (stroke stored, 235 ink px rendered)
- a page that already has strokes still shows them (`.pageInk` 640 px after reopening the file)
- pinch still zooms without changing pages; console clean

## v124 — 2026-12-12 (بتشوف الأداة الشغالة، و OCR بيقرا الصفحة اللي قدامك)

### What changed (for the user)
- شارة صغيرة فوق الشاشة بتقول لك انت شغال بإيه دلوقتي: «قلم» أو «تظليل» أو «ممحاة»،
  ومعاها نقطة بلون القلم. الضغط على الشارة بيفصل الأداة.
- شريط أدوات الحبر (تراجع / ممحاة / إعادة / مسح الصفحة / OCR) كان قاعد فوق شريط التنقل
  بالظبط وبيغطي رقم الصفحة وأزرار التالي والسابق؛ بقى فوقه ومش بيتلاقى معاه.
- OCR في القراءة المتصلة كان بيقرا الصفحة الأولى ويحفظ نصها باسم الصفحة اللي انت واقف عليها؛
  بقى بيقرا الصفحة اللي على الشاشة فعلاً ويحفظها في مكانها الصح.
- «مسح الصفحة» بيقول «اتمسحت الصفحة» بعد ما يمسح.

### What is in this release (technical)
- `tool-chip.js` (new): a small pill above the reader showing the armed tool. It watches the
  `primary` class on `#draw` / `#highlight` / `#erase21` / `#ipErase` with a MutationObserver plus a
  800 ms fallback, shows the pen colour from `#color`, hides itself outside reading and while the
  search bar is open, and disarms by clicking the armed button.
- `file-guard.js`: loads `tool-chip.js` at the end of the loader chain; `sha3rawy-sw.js` precaches it.
- `theme.css`: `#reader>.inkbar` moved to `bottom:152px` (it was sharing `bottom:92px` with the pager,
  measured rects: pager 700..752, inkbar 694..750 before, 636..692 after) and hidden while searching.
- `ocr.js`: new `pageCanvas()` returns the canvas of the current `.cp` slot in continuous mode
  (with a short wait for it to be drawn) instead of `#canvas`, which held the last single-page render.
  Measured before: on page 5 the OCR stored page 1 text under `ocr:<file>:5`. After: page 5 text under page 5.
- `ink-plus.js`: `clear21` now reports «اتمسحت الصفحة».
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v124`; `update-prompt.js` PAGE_VERSION 124.

### Verified (headless Chrome 390x844, dpr 2)
- chip: idle hidden; «قلم ×» with the pen colour; «تظليل ×» with the yellow dot; «ممحاة ×»; tapping
  the chip disarms and it disappears
- bars: pager 700..752, ink bar 636..692, dock 764..836 — no overlap
- OCR on page 5 of a 300-page file in continuous mode: stored `page 5 => Lecture 1 — Respiratory
  volumes / Slide 5 of 300` (matches the page), status «خلص الـOCR — راجع النص»
- «مسح الصفحة» -> status «اتمسحت الصفحة»
- console clean

## v123 — 2026-12-12 (زرار «إعادة» بقى يرجّع اللي شلته)

### What changed (for the user)
- زرار «إعادة» جوه ورقة «المزيد» كان مابيرجّعش أي حاجة مهما عملت. دلوقتي بيرجّع الخط اللي
  شلته بـ«تراجع»، خطوة خطوة، وبيقفل لما ميبقاش فيه حاجة ترجع.
- «مسح الصفحة» بيمسح الصفحة وبعد كده مفيش حاجة ترجع بالغلط من المسح.
- باقي أزرار الورقة (تراجع، ممحاة، OCR، اللون) اتأكدنا إنها بتشتغل، واتأكدنا كمان إن الورقة
  نفسها مابتتقفلش قبل ما الضغطة توصل للزرار.

### What was wrong (technical)
`ink-plus.js` replaced `#undo`'s `onclick` with a handler that pops the last stroke and rewrites
storage, but never recorded what it removed. The app's original undo (which pushed the old array
into `redoHistory`) was therefore gone, and `#redo21` — which reads `redoHistory` — always found an
empty stack and returned early. So undo worked and redo could never work.
Fix: ink-plus keeps its own per-page redo stack (`ipRedo`, keyed by `ink:<file>:<page>`), fed by
undo, consumed by redo, capped at 60 entries, and cleared by `clear21`. Undo and redo now also say
«مفيش خطوة ترجعها» / «مفيش حاجة ترجعها» when there is nothing to do instead of failing silently.

### Verified (headless Chrome 390x844, real touch taps on the sheet buttons)
Seeded two strokes on page 1 of an 8-page PDF, then tapped the buttons in the «المزيد» sheet:
- تراجع: 2 -> 1 -> 0, then «مفيش خطوة ترجعها»
- إعادة: 0 -> 1 -> 2, then «مفيش حاجة ترجعها»
- مسح الصفحة: 2 -> 0, and undo/redo afterwards stay at 0
- ممحاة: switches to eraser mode (status «الممحاة: امسح على الجزء اللي عايزه بس», button goes primary)
- OCR: closes the sheet and opens its own choice box («الصفحة اللي قدامي / كل الصفحات»), and a run
  on one page finished with «خلص الـOCR — راجع النص»
Sweep of every button in the dock sheet: all respond, no exceptions, console clean.

## v122 — 2026-12-12 (التكبير بإصبعين بيفضل على نفس الشريحة)

### What changed (for the user)
- لما تكبّر شريحة بإصبعين، القارئ بيفضل على نفس الشريحة ومش بينطقللي بعدها، والتكبير بيحصل عادي.
- التصغير بإصبعين كمان بيفضل على نفس الشريحة.
- التمرير بإصبع واحد لتحت/لفوق بين الشرائح زي ما هو، وأزرار السابق/التالي شغالة.

### What was wrong (technical)
Two separate faults in the pinch path, both in `sha3rawy-4.0.html`:
1. `zoomAnchor()` picked the page under the midpoint of the two fingers (`slots.find(...)`). A 16:9 slide is ~217 px tall on a phone, so three or four slides are on screen and the midpoint is usually on the NEXT slide. The anchor page then became that slide, `applyZoom` set `page` to it and scrolled there. Now the anchor is always the current page (`slots[page-1]`); when the pinch point is outside it, or the page fits the screen (a slide), the anchor is the page's top edge, so the slide grows downward and stays put.
2. `restoreAnchor()` measured the slot with `getBoundingClientRect()` while the pinch preview transform (`scale(ratio)` on `#continuousPages` / `#sheet`) was still applied, so the measured rect was scaled by the pinch ratio and the scroll correction was wrong (measured: slot height read as 1051 px instead of 478 at ratio 2.2, and 54 px instead of 109 at ratio 0.5). The transform is now cleared at the top of `restoreAnchor` before measuring. Both fixes are inside the two existing functions; nothing else in the shell changed.

### Verified (headless Chrome, 390x844 and 360x800, dpr 2, real CDP two-finger gestures)
- deck: pinch in at mid-screen 386 -> 849 px, page stays 1/7, slide top stays at 54 px; pinch on the slide itself, same; pinch out 386 -> 193 px, page stays; pinch after jumping to slide 3 stays on 3/7 with the slide top still at 54 px
- one-finger vertical scroll still changes slides (3 -> 4), `#next` still works, page counter follows
- PDF: pinch still zooms about the finger point (386 -> 849 px) and the page does not change
- console clean at both sizes

## v121 — 2026-12-12 (شبكة الشرائح بقت تشتغل لكل الملفات)

### What changed (for the user)
- زرار «شرائح» (شبكة الصفحات) بقى يفتح ملفات PowerPoint كمان، مش الـPDF بس — بتشوف كل
  الشرائح صور صغيرة وتدوس على أي واحدة تروحلها على طول، والشريحة اللي انت فيها محدّدة بإطار.
- الشبكة بقت بتفتح فوراً في الملفات الطويلة: في ملف 300 صفحة كانت بترسم 300 صورة مرة واحدة
  (تقيل على الموبايل)، دلوقتي بترسم اللي على الشاشة بس والباقي لما تنزل عليه.
- صور الشرائح بقت أوضح (بترسم بدقة مضاعفة والـCSS بيصغّرها) والكارت بقى على مقاس الصورة.

### What is in this release (technical)
- `thumbs.js`: `show()` uses `window.__sha3rawySlides.currentDoc()` when a deck is open instead of
  `pdfjsLib.getDocument` (which cannot read .pptx); painting moved from a sequential loop over all
  pages to an IntersectionObserver inside `#thGrid` (`rootMargin:'400px'`), with `io.disconnect()`
  in `close()`; `#thGrid` gets `min-height:0` (flex scroller) and `align-content:start`;
  thumbnails render at min(240/w, 180/h) and are CSS-scaled down.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v121`; `update-prompt.js` PAGE_VERSION 121.

### Verified (headless Chrome 390x844, dpr 2)
- 300-page PDF: grid opens in ~22 ms, 30 of 300 thumbnails painted at open (was 300), tapping
  thumbnail 40 jumps to 40/300, search for a marker on page 287 finds it in ~1.5 s.
- 7-slide deck: grid opens in ~11 ms with all 7 slide thumbnails, tapping slide 5 jumps to 5/7.
- Console clean; a normal PDF still opens and scrolls.

## v120 — 2026-12-12 (PowerPoint opens directly)

### What changed (for the user)
- ملفات PowerPoint (.pptx) بتتفتح جوه التطبيق على طول: بتختار الملف، بتظهر كارت في المكتبة،
  وبتفتحه فتظهر الشرائح صفحات في نفس القارئ — تقلّب بينها بالسهم، تكبّر بالزرار أو بالصباعين،
  العدّاد بيوريك صفحة كام من كام، الوضع الليلي شغال، والملف محفوظ على الجهاز ويفتح بدون إنترنت.
- مش لازم تحوّل الشرائح لـ PDF الأول (التحويل لسه موجود في الكود كخيار تصدير، بس مش الطريق الوحيد).
- شريط التنقل تحت (السابق / التالي / التكبير / Fit) كان مستخبي ورا شريط البحث ومش بيتداس عليه؛
  اتصلّح وبقى ظاهر وشغال.
- البحث جوه ملف الشرائح كان بيقول «تعذر تجهيز البحث»؛ بقى بيدوّر في كل الشرائح ويوديك للصفحة
  ويلوّن الكلمة، عربي وإنجليزي.

### What is in this release (technical)
- `pptx-slides.js`: exposes `currentDoc()` so `find-all.js` can scan the open deck instead of trying
  to open the .pptx with pdfjs.
- `find-all.js`: `docFor()` returns the live slide document when one is open (numPages/getPage/getTextContent
  already match the pdfjs shape), so search, hit counts, jump and highlight work on decks.
- `theme.css`: the reader search row was targeted as `#reader>.bar:last-child`, but `mark-jump.js` appends
  `#jmFab` after it, so the rule stopped matching and the search row sat on top of the pager bar
  (`elementFromPoint` on #next/#plus returned #search). Now targeted with `#reader>.bar:has(>#search)`,
  hidden unless `body.uiSearchOn`, and lifted to `bottom:164px` so both rows are usable.
- `sha3rawy-sw.js` CACHE `sha3rawy-study-v120`; `update-prompt.js` PAGE_VERSION 120.

### Verified (headless Chrome, 390x844 and 360x800, device scale 2)
- 7-slide deck and an 8-slide deck with a SmartArt diagram: card appears in the library with a thumbnail,
  opens as pages, arrow paging 1->2->3, zoom 386->463->540 px, pinch 386->1004 px, page counter, night mode,
  search finds "Frank" on slide 2 and «الانقباض» on slide 6 with the word highlighted, deck reopens with
  the network off, a normal PDF still opens, console clean.
- Test decks: /downloads/work/decks/deck-real.pptx (title, bullets, 4 images, table, chart, Arabic, full-bleed)
  and deck-smartart.pptx (same plus a hand-built SmartArt part with drawing1.xml).

## v119 — 2026-12-12 (first batched release)

Published state of the live links:
- https://sha3rawy-pdf.pages.dev/
- https://mahmoudelshaarawy004-sketch.github.io/sha3rawy-pdf/

### What changed (for the user)
- زر «ممحاة» في الشريط تحت: مسحة واحدة توصّلك للممحاة، ومعاها 3 أحجام.
- شلت زر «ترجمة» المستقل من الشريط زي ما طلبت؛ الترجمة بقت بضغطة على الكلمة من شريط التحديد.
- شريط الأدوات بقى مرتّب وواسع على شاشة 360.
- رقم النسخة (v119) مابقاش يغطي أزرار «المزيد».

### What is in this release (technical)
- ink-plus.js: eraser button `#ipErase` in the toolbar slot freed by `#trxPage` (hidden); toolbar buttons 48px, colour/size carets 22px pills 6px apart; eraser size dots capped at 28px; ink bar (colour/undo/eraser/clear/OCR) shows while a tool is armed and sits above the bottom toolbar.
- update-prompt.js: version chip z-index 60 (below `#uiSheet` at 70); update bar with one-tap reload.
- sha3rawy-sw.js: CACHE `sha3rawy-study-v119`.

### Carried in from the audit batch (v103–v118)
flat merged highlight, light highlight colour, stroke-level continuous erase, rAF ink pipeline, colour palette from carets, two-finger pan while drawing, scrub rail on the right with a fading counter, exact-character touch selection (completes on touchend/pointercancel), pinch keeps its scale during commit, «حفظ PPTX» export in the page editor, version chip + update bar.

## How to publish a batch
1. Work in the working copy: `/downloads/work` (a full copy of the repo; `translate-fix.js` was fetched to complete it).
2. Verify locally, no deploy needed:
   `cd /downloads/work && (python3 -m http.server 8099 >/tmp/srv.log 2>&1 &) ; sleep 2 ; cd /tmp/harness && node <harness> ; pkill -f "http.server 8099"`
   Harnesses point at `http://127.0.0.1:8099/sha3rawy-4.0.html` (`/tmp/harness`: tbshot.mjs, tbshot390.mjs, chipshot.mjs, selpopup.mjs, live119.mjs, touchperf.mjs, railtest.mjs, pptxexp.mjs, audit360.mjs).
3. Bump together: `sha3rawy-sw.js` `CACHE = 'sha3rawy-study-vNNN'` and `update-prompt.js` `PAGE_VERSION = NNN`.
4. Deploy with the helpers: `bash /tmp/fix1.sh <file> /downloads/work/<file> "<commit message>" "<marker that must appear>"` for existing files, `/tmp/fix2.sh` for new ones (they need a cloud-browser lease; `sed -i "s/^L=.*$/L=<lease>/" /tmp/fix1.sh /tmp/fix2.sh`). GitHub login lives on browser config **config-h**; other configs are signed out and every edit fails with FAIL.
5. Verify hashes against `https://api.github.com/repos/mahmoudelshaarawy004-sketch/sha3rawy-pdf/contents/<file>` (raw.githubusercontent can be stale), then the live page with `?v=NNN` at 360 and 390.
6. Report to main: version, changelog in his words, what is still open.

## Open items
- read-aloud: cannot be judged in headless Chrome (no TTS voices) — needs one check on a real phone.
- home-screen redesign: mockups sent, waiting on his pick (do not change the live home design before that).
- one-finger swipe to turn pages: rejected (conflicts with the app's own gestures and the browser's edge-swipe navigation).
