# Деплой лендінга + налаштування календаря

Покрокова інструкція, як опублікувати сайт для зовнішніх користувачів (безкоштовний хостинг Netlify із субдоменом `*.netlify.app`) і під'єднати Google Calendar до кнопки «Book a meet».

Команди виконуй у терміналі з кореня проєкту (`/Users/ppryvalov/Developer/CV`).

---

## Частина 0. Перед деплоєм (5 хв)

1. **Встав booking-лінк** (щоб кнопки «Book a meet» працювали одразу) — див. [Частину 4](#частина-4--налаштування-google-calendar). Можна зробити і після деплою: правка → `git push` → авто-оновлення.
2. **(Опційно) фото** — заміни `assets/photo.svg` на реальне (напр. `assets/photo.jpg`) і онови `src` у `.hero__photo` в `index.html`.
3. **Локальна перевірка** (сайт треба відкривати через HTTP, не подвійним кліком):
   ```bash
   python3 -m http.server 8000
   ```
   Відкрий **http://localhost:8000** і перевір: перемикання EN/UA, темна/світла тема, фільтр проєктів, кнопка «Book a meet», мобільний вигляд. Зупинити сервер — `Ctrl+C`.

---

## Частина 1. Git + GitHub

> Потрібен акаунт на [github.com](https://github.com). CLI `gh` не обов'язковий — нижче є і ручний варіант.

### 1.1 Ініціалізувати git і зробити перший коміт
```bash
git init
git add .
git commit -m "Initial commit: bilingual iOS CV landing"
git branch -M main
```

### 1.2 Створити репозиторій на GitHub і запушити

**Варіант A — через GitHub CLI (найшвидше):**
```bash
gh repo create pavlo-pryvalov-cv --public --source=. --remote=origin --push
```

**Варіант B — вручну:**
1. Зайди на [github.com/new](https://github.com/new), створи **порожній** репозиторій `pavlo-pryvalov-cv` (без README/gitignore).
2. Під'єднай і запуш:
   ```bash
   git remote add origin https://github.com/<твій-username>/pavlo-pryvalov-cv.git
   git push -u origin main
   ```

---

## Частина 2. Публікація на Netlify

> Безкоштовно, з авто-деплоєм при кожному `git push`. Білд-крок не потрібен — сайт статичний.

1. Зайди на [app.netlify.com](https://app.netlify.com) і залогінься (можна через GitHub).
2. **Add new site → Import an existing project**.
3. **Deploy with GitHub** → дозволь доступ → обери репозиторій `pavlo-pryvalov-cv`.
4. Налаштування білду (Netlify підхопить їх із `netlify.toml`, але переконайся):
   - **Build command:** _(порожньо)_
   - **Publish directory:** `.`
5. **Deploy site**. За ~20–40 секунд сайт буде онлайн на адресі типу **`https://random-name-123.netlify.app`**.
6. **(Опційно) Змінити субдомен:** *Site configuration → Domain management → Options → Edit site name* → напр. `pavlo-pryvalov` → сайт стане `https://pavlo-pryvalov.netlify.app`.

Відтепер **кожен `git push` у `main` автоматично передеплоює** сайт.

### Альтернатива — Cloudflare Pages
1. [pages.cloudflare.com](https://pages.cloudflare.com) → **Create a project → Connect to Git** → обери репо.
2. **Framework preset:** `None` · **Build command:** _(порожньо)_ · **Build output directory:** `/`.
3. **Save and Deploy** → сайт на `https://<name>.pages.dev`.

---

## Частина 3. Після деплою

1. **Онови `og:url`** на живу адресу (щоб коректно виглядали прев'ю при шерингу в месенджерах/соцмережах). У `index.html` заміни:
   ```html
   <meta property="og:url" content="https://pavlo-pryvalov.netlify.app" />
   ```
   Потім:
   ```bash
   git add index.html && git commit -m "Set live og:url" && git push
   ```
2. **Перевір живий сайт** з телефона і з десктопа: мови, тема, кнопка «Book a meet», плавність.
3. **Додай посилання на сайт** у профіль (LinkedIn, GitHub, підпис у пошті).

---

## Частина 4. Налаштування Google Calendar

Мета: відвідувач тисне «Book a meet» → обирає вільний слот → Google **автоматично створює подію в обох календарях і надсилає інвайт із посиланням на Google Meet**.

> Використовуємо **Appointment schedule** — рідний інструмент Google. Персонального акаунта достатньо (дозволяє 1 розклад).

1. Відкрий [calendar.google.com](https://calendar.google.com) **на десктопі**.
2. **Create → Appointment schedule** (кнопка створення зліва вгорі).
3. **Назва + тривалість** — напр. «Intro call with Pavlo», 30 хв.
4. **Availability** — познач вікна, коли ти доступний (дні та години).
5. **🔑 Conferencing → Google Meet** — обов'язково: тоді кожне бронювання отримує Meet-лінк у події та інвайті.
6. **Booking form** — увімкни поля «ім'я» та «email» (email обов'язковий — на нього прийде інвайт).
7. (Опційно) buffer time між зустрічами, максимум бронювань на день, мінімальний час до зустрічі.
8. **Save → Open booking page → Share → Copy link** (вигляд `https://calendar.app.google/XXXXXXXX`).
9. Встав лінк у **`data/cv.json`**:
   ```json
   "booking": { "url": "https://calendar.app.google/XXXXXXXX" }
   ```
10. Задеплой зміну:
    ```bash
    git add data/cv.json && git commit -m "Add booking link" && git push
    ```
    Усі три кнопки «Book a meet» (банер, хедер, меню) оновляться автоматично.

**Перевірка:** відкрий живий сайт → «Book a meet» → має відкритись твоя сторінка бронювання; тестове бронювання має надіслати інвайт із Meet-лінком.

---

## Частина 5. Аналітика конверсії (опційно, але рекомендовано)

Сайт уже трекає воронку `book_view → book_click → book_completed` локально (перевір у консолі браузера: `cvAnalytics.report()`). Щоб бачити ці події в **Google Analytics 4**:

1. Створи property на [analytics.google.com](https://analytics.google.com) → отримай **Measurement ID** (`G-XXXXXXX`).
2. Додай стандартний gtag-снипет одразу після `<head>` в `index.html`:
   ```html
   <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
   <script>
     window.dataLayer = window.dataLayer || [];
     function gtag(){dataLayer.push(arguments);}
     gtag('js', new Date());
     gtag('config', 'G-XXXXXXX');
   </script>
   ```
3. `git commit` + `git push`. Далі всі події (`book_click{source}` тощо) підуть у GA4 автоматично.

**Точний `book_completed`:** Google Appointment Schedule не робить redirect назад, тож із чистим Google міряється **view → click**. Для 100% підтвердження бронювання підключи **Cal.com** або **Calendly** (теж синкають з Google Calendar + Meet) і постав у них redirect на `https://твій-сайт/?booked=1` — код зловить це й зарахує `book_completed`.

---

## Частина 6. Як оновлювати сайт надалі

Увесь контент — у JSON, розмітку правити не треба:

| Що змінити | Файл |
|---|---|
| Тексти інтерфейсу (nav, кнопки, заголовки) | `i18n/en.json`, `i18n/uk.json` (тримай ключі однаковими) |
| CV-контент (стек, досвід, проєкти, навички, контакти) | `data/cv.json` |
| Booking-лінк | `data/cv.json` → `booking.url` |

Після будь-якої правки:
```bash
git add -A && git commit -m "Update content" && git push
```
Netlify передеплоїть автоматично за ~30 секунд.

---

## Чеклист

- [ ] Booking-лінк вставлено в `data/cv.json`
- [ ] (Опц.) Реальне фото замість `assets/photo.svg`
- [ ] Локальна перевірка пройдена
- [ ] `git init` → commit → push на GitHub
- [ ] Netlify під'єднано, сайт онлайн
- [ ] Субдомен перейменовано (опц.)
- [ ] `og:url` оновлено на живу адресу
- [ ] Google Appointment Schedule налаштовано (з Google Meet)
- [ ] (Опц.) GA4 підключено
