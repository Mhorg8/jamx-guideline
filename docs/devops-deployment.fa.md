# راهنمای استقرار jamx-judline روی لینوکس

دامنهٔ سرویس [guidline.jaamxdev.ir](https://guidline.jaamxdev.ir) است. برنامه با Next.js و Node.js اجرا می‌شود و SQLite، بدنهٔ فشردهٔ مستندات و تصاویر را روی دیسک نگه می‌دارد. معماری پیشنهادی برای نسخهٔ فعلی یک نمونهٔ برنامه روی لینوکس، تحت systemd و پشت Nginx یا پراکسی موجود تیم است. [راهنمای استقرار Next.js](https://nextjs.org/docs/app/guides/self-hosting)

## قبل از استقرار

- سورس نسخهٔ تأییدشده و شناسهٔ کامیت را از تیم توسعه بگیرید. آدرس مخزن در این سند مشخص نشده است.
- Node.js 24 و npm را روی سرور نصب کنید. وابستگی‌ها را روی خود لینوکس نصب کنید تا ماژول بومی `better-sqlite3` با همان سیستم‌عامل و معماری سازگار باشد.
- کاربر سرویس بدون دسترسی root ایجاد کنید. مسیر نمونهٔ سورس `/opt/jamx-judline/current` و مسیر دادهٔ دائمی `/var/lib/jamx-judline` است. کاربر سرویس باید بتواند در مسیر داده بنویسد.
- رکورد DNS دامنه را به پراکسی یا IP سرور وصل کنید و گواهی TLS را روی پراکسی فعال کنید. پورت داخلی `3000` فقط روی loopback شنود کند.

## متغیرهای محیطی

فایل `/etc/jamx-judline.env` را روی سرور بسازید و دسترسی خواندن آن را به کاربران مجاز محدود کنید. نام `DOCHUB_PUBLIC_ORIGIN` فقط نام تنظیم آدرس عمومی همین برنامه است و به سرویس جداگانه‌ای اشاره نمی‌کند.

```dotenv
NODE_ENV=production
DATABASE_URL=/var/lib/jamx-judline/dochub.db
DOCUMENT_CONTENT_DIR=/var/lib/jamx-judline/content
UPLOAD_DIR=/var/lib/jamx-judline/uploads
DOCHUB_PUBLIC_ORIGIN=https://guidline.jaamxdev.ir
PUBLIC_API_ALLOWED_ORIGINS=
MAX_UPLOAD_BYTES=5242880
DOCHUB_ROUTE_REGISTRATION_TOKEN=
```

`PUBLIC_API_ALLOWED_ORIGINS` را فقط در صورت فراخوانی API از مرورگر روی دامنهٔ دیگر پر کنید. مقدار باید origin واقعی داشبورد با طرح `https://` و بدون اسلش انتهایی باشد. برای چند origin از کاما استفاده کنید. توکن ثبت خودکار مسیر اختیاری است. وقتی این قابلیت فعال شود، توکن محرمانه باید فقط در محیط سرور این برنامه و سرور داشبورد تنظیم شود.

## نصب، مهاجرت و Build

دستورها را در پوشهٔ نسخهٔ تأییدشده و تحت کاربر مجاز اجرا کنید. در استقرار اولیه مسیر داده باید آماده باشد. در ارتقا، بعد از نصب و build، پیش از مهاجرت سرویس قبلی را متوقف کنید و از داده‌ها بکاپ بگیرید.

```bash
cd /opt/jamx-judline/current
set -a
. /etc/jamx-judline.env
set +a
npm ci --include=dev
npm run build
npm run db:migrate
```

در سرور تولید `npm run db:seed` اجرا نکنید، مگر اینکه دادهٔ نمونه عمداً لازم باشد.

## اجرای دائمی با systemd

واحد نمونه برای `/etc/systemd/system/jamx-judline.service`. مسیر `npm` را با نصب واقعی Node.js روی سرور تطبیق دهید.

```ini
[Unit]
Description=jamx-judline
After=network.target

[Service]
User=jamx-judline
Group=jamx-judline
WorkingDirectory=/opt/jamx-judline/current
EnvironmentFile=/etc/jamx-judline.env
ExecStart=/usr/bin/npm run start -- --hostname 127.0.0.1 --port 3000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now jamx-judline
sudo systemctl status jamx-judline
sudo journalctl -u jamx-judline -n 100 --no-pager
```

## پراکسی و دسترسی

پراکسی درخواست‌های HTTPS را به `http://127.0.0.1:3000` بفرستد و `Host` و `X-Forwarded-Proto` را منتقل کند. سقف درخواست را با `MAX_UPLOAD_BYTES` هماهنگ کنید. [راهنمای Nginx Reverse Proxy](https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/)

| مسیر | سیاست دسترسی |
| --- | --- |
| `/api/v1/public/documents` و `/api/v1/public/documents/by-key` | `GET` و در صورت نیاز `OPTIONS` برای مصرف‌کنندگان |
| `/api/v1/public/media/*` | خواندن تصاویر؛ برای نمایش تصاویر در راهنمای کاربران در دسترس باشد |
| `/api/v1/public/documents/feedback` | در صورت فعال بودن بازخورد داشبورد، فقط `POST` و `OPTIONS` را مجاز کنید و روی پراکسی محدودیت نرخ بگذارید |
| `/`، `/routes`، `/documents/*`، `/integration` و سایر مسیرها | پیش‌فرض خصوصی، پشت VPN یا احراز هویت سازمانی روی پراکسی |
| `/api/v1/admin/*` | خصوصی؛ شامل ویرایش، حذف، دانلود، پیش‌نمایش و بارگذاری فایل |

پنل احراز هویت داخلی ندارد. برای ثبت خودکار مسیر، دسترسی `POST /api/v1/admin/routes/register` را از شبکهٔ سرور داشبورد مجاز کنید و هدر `Authorization` را تا برنامه عبور دهید. این مسیر به توکن برنامه نیاز دارد. مجوز CORS جایگزین کنترل دسترسی نیست.

## تست بعد از استقرار

از پنل خصوصی یک مسیر واقعی ثبت کنید، یک سند برای آن بسازید و منتشر کنید. در دستور زیر `/wallet` و `withdrawal-guide` را با مسیر و کلید همان سند جایگزین کنید.

```bash
BASE=https://guidline.jaamxdev.ir
curl -fsS -G "$BASE/api/v1/public/documents" \
  --data-urlencode 'route=/wallet'
curl -fsS -G "$BASE/api/v1/public/documents/by-key" \
  --data-urlencode 'route=/wallet' --data-urlencode 'key=withdrawal-guide'
curl -sS -o /dev/null -w '%{http_code}\n' "$BASE/api/v1/admin/routes"
```

از بیرون شبکهٔ مجاز، درخواست مدیریتی باید رد شود یا به ورود هدایت شود. از پنل مجاز، ویرایش و دانلود HTML را تست کنید. از داشبورد مصرف‌کننده، باز شدن سند و تصاویر را بررسی کنید. سپس سرویس را ری‌استارت کنید و مطمئن شوید سند همچنان قابل خواندن است.

## بکاپ و بازگشت

بکاپ سازگار باید SQLite و پوشه‌های `content` و `uploads` را با هم پوشش دهد. برای بکاپ پیش از مهاجرت، سرویس را متوقف کنید و از کل مسیر داده یک نسخهٔ پشتیبان بگیرید تا فایل‌های جانبی SQLite نیز در صورت وجود ثبت شوند. نسخه‌های پشتیبان را خارج از همان دیسک نگه دارید.

در صورت خرابی، ابتدا سرویس را متوقف کنید. اگر مهاجرت اجرا شده و نسخهٔ قبلی با طرح دیتابیس جدید سازگار نیست، نسخهٔ قبلی کد و بکاپ کامل دادهٔ قبل از مهاجرت را با هم برگردانید. بازیابی این بکاپ تغییرات نوشته‌شده بعد از زمان بکاپ را برمی‌گرداند. پس از شروع سرویس، تست خواندن و ویرایش را دوباره اجرا کنید.
