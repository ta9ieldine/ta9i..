# me wybe — بطاقة روابط شخصية

موقع صفحة واحدة (بدون أي مكتبات) فيه روابط **Discord** و **Instagram**، متجاوب مع الكمبيوتر والجوال.

## الملفات

| الملف | وظيفته |
| --- | --- |
| `index.html` | الاسم، الوصف، الروابط، الأيقونات |
| `styles.css` | الألوان، الخلفية المتحركة، التنسيقات |
| `app.js` | نسخ اليوزرنيم + تأثير الإضاءة مع الماوس |
| `assets/` | هنا تحط صورة البروفايل والخلفية لاحقاً |

## 1) تغيير الاسم والوصف

افتح `index.html` وغيّر هذي الأسطر:

```html
<h1 class="name">TA9I</h1>
<p class="tagline">you found me</p>
```

وكذلك الحروف اللي تظهر بدل الصورة لو ما فيه صورة:

```html
<div class="avatar" data-initials="T9">
  ...
  <span class="avatar__initials">T9</span>
```

## 2) تغيير روابط ديسكورد وإنستقرام

داخل `index.html` عدّل `href` و اليوزرنيم:

```html
<!-- Discord -->
<a class="link" href="https://discord.com/users/123456789012345678">
  ...
  <span class="link__handle">@username</span>
</a>
<button class="copy" data-copy="@username">

<!-- Instagram -->
<a class="link" href="https://instagram.com/username">
  ...
  <span class="link__handle">@username</span>
</a>
<button class="copy" data-copy="@username">
```

- رابط ديسكورد الصح: تروح على بروفايلك → كليك يمين → **Copy User ID**، وتحط الرقم بعد `https://discord.com/users/`
- إنستقرام: `https://instagram.com/اسم_حسابك`

> `data-copy` هو النص اللي ينتسخ لما يضغط الزائر على أيقونة النسخ.

## 3) صورة البروفايل

حط صورتك داخل مجلد `assets` باسم `avatar.png` (يفضل مربعة 400×400 أو أكبر).
لو ما فيه صورة، تظهر الحروف الأولى تلقائياً.

## 4) الخلفية والصورة (بعدين)

### خلفية فيديو

الفيديو جاهز في `assets/bg.mp4` مع صورة غلاف `assets/poster.jpg`، ويشتغل تلقائياً (muted + loop + playsinline عشان يشتغل بالجوال).

تغيير الفيديو: استبدل `assets/bg.mp4` بفيديو ثاني (نفس الاسم)، وغيّر `poster` في `index.html` لو تبغى غلاف جديد.

قواعد مهمة للفيديو:
- بدون صوت (`-an`) — المتصفحات تمنع التشغيل التلقائي مع الصوت.
- `H.264` + `yuv420p` + `+faststart` لأفضل توافق.
- خليه قصير وخفيف (5–15 ثانية، أقل من 5MB).

مثال ضغط وضبط:

```powershell
ffmpeg -y -ss 1 -t 12 -i "input.mp4" -an -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart assets/bg.mp4
```

> ملاحظة: الفيديو الحالي طولي (576×768)، ففي الشاشات العريضة يظهر كطبقة ضبابية مموّهة (`blur`) عشان ما يبان مقصوص/منقّط. على الجوال يظهر واضح.

### خلفية صورة بدل الفيديو

احذف وسم `<video>` من `index.html` وعدّل `body`:

```css
body {
  background: #050507 url("assets/bg.jpg") center / cover fixed no-repeat;
}
```

وللتحكم بالألوان، من أول الملف:

```css
:root {
  --bg: #050507;      /* خلفية الموقع */
  --ink: #ececed;     /* لون النص */
  --muted: #85858f;   /* النص الخفيف */
}
```

الثيم الحالي أبيض/أسود (monochrome). لو تبغى ترجع ألوان للمنصات، أضف متغيرين واستخدمهم في `.link__icon`:

```css
:root {
  --discord: #5865f2;
  --insta: #ee2a7b;
}
```

## 5) كيف تشوف الموقع

اضغط دبل كليك على `index.html` — يفتح في المتصفح مباشرة.

للتجربة على الجوال مع نفس شبكة الواي فاي:

```powershell
cd "$env:USERPROFILE\Desktop\me wybe"
python -m http.server 8080
```

بعدها افتح من الجوال: `http://IP-الكمبيوتر:8080`

## 6) النشر على الإنترنت (اختياري)

أسهل طريقتين:

1. **Netlify Drop** — تسحب المجلد كامل على <https://app.netlify.com/drop> ويصير لك لينك.
2. **GitHub Pages** — تسوي ريبو، ترفع الملفات، وتفعّل Pages من Settings.

## الميزات

- ثيم غامض أحادي اللون (أسود/رمادي/فضي) مع ضباب متحرك وحبيبات فيلم (grain).
- خط رفيع بحروف متباعدة للاسم، وأيقونات هادئة بدون ألوان.
- إضاءة تتبع الماوس على الكمبيوتر (ما تظهر بالجوال).
- أنيميشن دخول متتابع للأزرار.
- زر نسخ اليوزرنيم مع رسالة تأكيد.
- دعم كامل للجوال + `prefers-reduced-motion` + حالات focus للكيبورد.
