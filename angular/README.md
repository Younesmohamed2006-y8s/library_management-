# نظام إدارة المكتبة — Spring Boot + Angular

مشروع إدارة مكتبة كامل: باك اند Spring Boot بيقدّم REST API، وواجهة أمامية Angular عربية باتجاه RTL.
الواجهة فيها ثلاث شاشات (الكتب، الأعضاء، الإعارة) بنفس الوظائف القديمة، لكن مبنية بـ Angular 22 و TypeScript.

## الوظائف

- **الكتب:** جدول بكل الكتب، إضافة، تعديل، حذف بعد تأكيد، وبحث بالعنوان أو المؤلف أو ISBN أو التصنيف.
- **الأعضاء:** جدول الأعضاء، إضافة، تعديل، حذف بعد تأكيد، وبحث بالاسم أو البريد أو الهاتف.
- **الإعارة:** تسجيل إعارة كتاب لعضو، إرجاع الكتاب، حذف السجل، وفلترة (الكل / النشطة / المتأخرة / المرتجعة).
- **الهيدر:** أرقام مباشرة (عدد الكتب، النسخ المتاحة، الأعضاء، الإعارات النشطة، المتأخرة) وبتتحدّث بعد أي عملية.
- رسائل نجاح وخطأ بالعربي، ونافذة تأكيد قبل أي حذف.

## المكوّنات

| الجزء | التقنية |
| --- | --- |
| الباك اند | Spring Boot 2.7.18، Java 11، Spring Data JPA، MySQL 8 |
| الفرونت اند | Angular 22.3، TypeScript 6، standalone components + signals، HttpClient |
| الربط | REST تحت `/api`، وفي وضع التطوير فيه proxy من `ng serve` |

## المتطلبات

- JDK 11 أو أحدث (تم الاختبار على JDK 17).
- Node.js 20 أو أحدث مع npm (تم الاختبار على Node 22.24 و npm 10.9).
- مش محتاج تنزّل Maven — المشروع فيه `mvnw` بينزّله لوحده.

## التشغيل — الطريقة الأولى: وضع التطوير (`ng serve` + proxy)

الباك اند والفرونت اند بيشتغلوا في نفس الوقت، والتعديل في كود Angular بيظهر فوراً.

```bash
# التيرمينال الأول: الباك اند على المنفذ 8090
# كلمة سر MySQL من متغير البيئة DB_PASSWORD (الافتراضي: root وكلمة سر فاضية)
cd backend
./mvnw spring-boot:run
```

```bash
# التيرمينال التاني: الفرونت اند على المنفذ 4200
cd frontend
npm install
npm start
```

افتح `http://localhost:4200`.

`npm start` هو نفسه `ng serve`، وبيقرأ `frontend/proxy.conf.json` اللي بيحوّل أي طلب `/api/...` إلى `http://localhost:8090`.
لو غيّرت منفذ الباك اند، غيّر `target` في نفس الملف.

## التشغيل — الطريقة الثانية: jar واحد يخدم كل حاجة

الفرونت اند بيتبني جوه مجلد `backend/src/main/resources/static`، وبعدها Spring Boot بيخدم الصفحة والـ API من نفس المنفذ.

```bash
cd frontend
npm install
npm run build      # الناتج يروح على ../backend/src/main/resources/static
cd ..
```

بعد كده فيه اختيارين (جوه مجلد `backend`):

```bash
cd backend

# أ) تشغيل مباشر
./mvnw spring-boot:run

# ب) أو بناء jar وتشغيله
./mvnw clean package
java -jar target/library-management-1.0.0.jar
```

افتح `http://localhost:8090`.

> مهم: `backend/src/main/resources/static` ناتج بناء، مش كود مكتوب بإيدك. أي تعديل في الواجهة مكانه `frontend/src`، وبعدها `npm run build` تاني.

## الأوامر باختصار

| الأمر | بيعمل إيه |
| --- | --- |
| `cd backend && ./mvnw spring-boot:run` | يشغّل الباك اند على 8090 |
| `cd frontend && npm install` | ينزّل مكتبات Angular |
| `cd frontend && npm start` | يشغّل `ng serve` على 4200 مع proxy لـ `/api` |
| `cd frontend && npm run build` | يبني Angular في `backend/src/main/resources/static` |
| `cd backend && ./mvnw clean package` | يعمل jar كامل في `backend/target/` |
| `java -jar backend/target/library-management-1.0.0.jar --server.port=9090` | يشغّل الـ jar على منفذ تاني |

## هيكل المشروع

```
library-management/
├── backend/                         ← مشروع Spring Boot (REST API + MySQL)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/main/
│       ├── java/com/library/management/
│       │   ├── LibraryApplication.java
│       │   ├── config/              ← إعدادات CORS وبيانات البداية
│       │   ├── controller/          ← REST Controllers + معالج الأخطاء
│       │   ├── model/               ← Entities + DTOs (Book, Member, Loan, LoanRequest, ApiError)
│       │   ├── Repository/          ← Spring Data JPA Repositories
│       │   └── service/             ← منطق العمل + ApiException
│       └── resources/
│           ├── application.properties
│           └── static/              ← ناتج npm run build (index.html + main-*.js + styles-*.css)
├── frontend/                        ← مشروع Angular
│   ├── angular.json                 ← البناء موجّه إلى ../backend/src/main/resources/static
│   ├── proxy.conf.json              ← تحويل /api إلى localhost:8090 في وضع التطوير
│   ├── package.json
│   └── src/
│       ├── index.html               ← <html lang="ar" dir="rtl">
│       ├── styles.css               ← الستايل العام
│       └── app/
│           ├── app.ts / app.html    ← الهيدر + الإحصائيات + التابات + التنبيهات ونافذة التأكيد
│           ├── core/                ← الموديلات، library.service (HttpClient + signals)، toast، confirm، تواريخ، أدوات مساعدة (debounce / loader)
│           └── features/
│               ├── books/           ← شاشة الكتب
│               ├── members/         ← شاشة الأعضاء
│               └── loans/           ← شاشة الإعارة
└── README.md
```

## REST API

| الطلب | الوظيفة |
| --- | --- |
| `GET /api/books?q=` | كل الكتب أو بحث بالعنوان/المؤلف/ISBN/التصنيف |
| `GET /api/books/{id}` | كتاب واحد |
| `POST /api/books` | إضافة كتاب |
| `PUT /api/books/{id}` | تعديل كتاب |
| `DELETE /api/books/{id}` | حذف كتاب (ممنوع لو عليه إعارة نشطة) |
| `GET /api/members?q=` | كل الأعضاء أو بحث بالاسم/البريد/الهاتف |
| `GET /api/members/{id}` | عضو واحد |
| `POST /api/members` | إضافة عضو |
| `PUT /api/members/{id}` | تعديل عضو |
| `DELETE /api/members/{id}` | حذف عضو (ممنوع لو عليه كتب معارة) |
| `GET /api/loans?status=&memberId=` | الإعارات، مع فلترة `all` أو `active` أو `overdue` أو `returned` |
| `POST /api/loans` | إعارة كتاب: `{ "bookId": 1, "memberId": 2, "dueDate": "2026-12-29" }` |
| `POST /api/loans/{id}/return` | إرجاع الكتاب |
| `DELETE /api/loans/{id}` | حذف سجل إعارة |

قواعد الباك اند زي ما هي: ISBN فريد، بريد العضو فريد، عدد النسخ ما ينزلش تحت عدد المعار، وأي خطأ بيرجع JSON فيه `message` بالعربي (وفيه `fieldErrors` في حالة التحقق من الحقول).

## قاعدة البيانات

MySQL 8 — قاعدة بيانات باسم `library_angular_db`، والجداول بتتعمل تلقائياً (Hibernate `ddl-auto=update`).

- الاتصال الافتراضي: `jdbc:mysql://127.0.0.1:3307/library_angular_db` — المستخدم `root` وكلمة السر من متغير البيئة `DB_PASSWORD` (وكمان فيه `DB_USERNAME` لو حبيت تغيّر المستخدم).
- لو MySQL عندك على بورت تاني، عدّل `spring.datasource.url` في `backend/src/main/resources/application.properties`.
- فيه بيانات تجريبية (5 كتب و3 أعضاء) بتتحمّل أول مرة بس من `config/DataInitializer.java` لو الجداول فاضية — امسحها لو عايز تبدأ فاضي.

## اللي تم اختباره

- `npm run build` نجح (Angular 22.3).
- 23 فحص على الـ REST API: قراءة، إضافة، تعديل، بحث، حذف، إعارة، إرجاع، وأخطاء 400/404/409.
- فحص في متصفح حقيقي على `http://localhost:8090` بعد البناء: تحميل الصفحة RTL، إضافة وتعديل وحذف كتاب، بحث، إضافة عضو، إعارة وإرجاع، الفلاتر، والإحصائيات — بدون أي خطأ في الكونسول.
- وضع التطوير (`ng serve` + proxy) اتأكد إنه بيجيب البيانات من الباك اند على 8090.
- الواجهة اتنضفت: تصميم بسيط هادي، النص في المنتصف، مفيش نجوم في الحقول ولا لوجو، وفيه footer.
