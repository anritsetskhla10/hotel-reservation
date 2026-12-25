# დარჩი · Hotel Reservation

[![CI](https://github.com/anritsetskhla10/hotel-reservation/actions/workflows/ci.yml/badge.svg)](https://github.com/anritsetskhla10/hotel-reservation/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/demo-darchi--hotel.vercel.app-215b45)](https://darchi-hotel.vercel.app)

**In English:** Darchi is a hotel booking platform. Guests search hotels and rooms by city, dates and filters, send a booking request and follow it in their profile. Owners manage hotels, rooms, photos and requests from the same site. The interface is in Georgian and English.

- **Live:** [darchi-hotel.vercel.app](https://darchi-hotel.vercel.app) (one-click demo login) · [API docs](https://darchi-hotel.vercel.app/api/docs/) · [How it works](https://portfolio-anri.vercel.app/en/projects/darchi-hotel-reservation)
- **Backend:** Django, Django REST Framework, PostgreSQL. **Frontend:** React, TypeScript, Vite, Tailwind CSS. **CI:** Django tests, frontend tests and Playwright on GitHub Actions.
- **No double bookings:** the service locks the room row with `select_for_update()`, and a PostgreSQL exclusion constraint rejects overlapping confirmed bookings even if another code path writes to the table.
- **Run it:** `docker compose up --build -d`, then `docker compose exec backend python manage.py seed_demo`, and open http://localhost:8080.

The rest of this README is in Georgian.

---

„დარჩი“ არის სასტუმროებისა და ნომრების ძებნის, დაჯავშნისა და მფლობელის მხრიდან მართვის ფულსტეკ ვებაპლიკაცია. სტუმარი ეძებს სასტუმროებსა და ნომრებს ქალაქით, თარიღებითა და ფილტრებით, აგზავნის ჯავშნის მოთხოვნას და პასუხს პროფილში ნახულობს. სასტუმროს მფლობელი იმავე ინტერფეისიდან მართავს სასტუმროებს, ნომრებს, გალერეებსა და შემოსულ მოთხოვნებს.

## ცოცხალი დემო

- **საიტი:** [https://darchi-hotel.vercel.app](https://darchi-hotel.vercel.app)
- **API დოკუმენტაცია (Swagger UI):** [https://darchi-hotel.vercel.app/api/docs/](https://darchi-hotel.vercel.app/api/docs/)
- **დემო სტუმარი:** `demo_guest` / `DemoGuest!2026`
- **დემო მფლობელი:** `demo_owner` / `DemoOwner!2026`

## ტექნოლოგიები

- **ბექენდი** — Python 3.14, Django 6.1, Django REST Framework, PostgreSQL 18 (`btree_gist`), `drf-spectacular` (OpenAPI/Swagger), `fpdf2` (PDF ვაუჩერები), WhiteNoise, Gunicorn.
- **ფრონტენდი** — React 19, TypeScript, Vite 8, React Router 8, Tailwind CSS 4, Leaflet (OpenStreetMap), Oxlint, Playwright (E2E).
- **ავთენტიფიკაცია და უსაფრთხოება** — Django-ს სესიები, HttpOnly/SameSite ქუქიები, CSRF დაცვა, DRF rate limiting (throttling) და სურათების მკაცრი ვალიდაცია.
- **ინფრასტრუქტურა და CI** — Docker, Vercel, Neon PostgreSQL, Cloudinary და GitHub Actions CI.

## ძირითადი ფუნქციები

- **მთავარი გვერდი და სრული ორენოვანი მხარდაჭერა (KA / EN)** — ჰერო სექცია სწრაფი ძებნის პანელით, შერჩეული ქალაქები, გამორჩეული ნომრები, ერთ-კლიკიანი დემო შესვლა და როგორც ინტერფეისის, ისე სასტუმროებისა და ნომრების ინგლისური მონაცემები.
- **ინტერაქტიული რუკა (Leaflet + OpenStreetMap)** — სასტუმროების კატალოგში „სია / რუკა“ გადამრთველი რეიტინგიანი პინებით და მდებარეობის რუკა სასტუმროს დეტალურ გვერდზე.
- **ჯავშნის PDF ქვითარი** — დადასტურებულ ჯავშანზე ბექენდში გენერირებული ორენოვანი PDF ვაუჩერის გადმოწერა (`/api/bookings/{id}/voucher/?lang=ka|en`).
- **ძებნა, ფილტრაცია და პაგინაცია** — სასტუმროებისა და ნომრების ტექსტური ძებნა (`search`), ქალაქის, სასტუმროს, კეთილმოწყობის (`amenities`), ნომრის ტიპის, სტუმრების რაოდენობის, ფასის, თარიღებისა და გამორჩეული სტატუსის ფილტრები, ფასითა და რეიტინგით დალაგება და სერვერული პაგინაცია. ფილტრები ინახება URL-ში.
- **ხელმისაწვდომობის კალენდარი და დაჯავშნა** — თვიური კალენდარი `Asia/Tbilisi` დროის სარტყლით, თარიღების შენარჩუნება ძებნიდან დეტალების გვერდამდე, ზუსტი ფასის გამოთვლა და საკონტაქტო მონაცემების ავტომატური შევსება შესული მომხმარებლისთვის.
- **ვერიფიცირებული შეფასებები და რჩეულები** — დასრულებულ დადასტურებულ ჯავშანზე 1–5 ვარსკვლავიანი შეფასების დატოვება (`OneToOne`), საშუალო რეიტინგების ბაზის აგრეგაცია და რჩეული სასტუმროების სია (Wishlist).
- **სტუმრის პროფილი** — პირადი ინფორმაციის რედაქტირება, პაროლის შეცვლა სესიის შენარჩუნებით, რჩეული სასტუმროები, ჯავშნების ნახვა (მომავალი / მოლოდინში / ისტორია), ქალაქით ფილტრაცია, გაუქმება შესვლის დღემდე და შეფასების დატოვება.
- **მფლობელის კაბინეტი და ანალიტიკა** — სასტუმროებისა (კეთილმოწყობით) და ნომრების დამატება/რედაქტირება, სასტუმროს დროებითი გამორთვა (`is_active`), გალერეის ფოტოების მართვა (მაქს. 15 ფოტო, JPEG/PNG/WEBP, 4 მბ-მდე), შემოსული მოთხოვნების ფილტრაცია და ანალიტიკის დაშბორდი (შემოსავალი, თვიური დინამიკა, დადასტურების მაჩვენებელი, რეიტინგი).
- **შეტყობინებები და ადმინისტრირება** — ელფოსტის შეტყობინებები ჯავშნის სტატუსის ცვლილებებზე და Django Admin სასტუმროების მოდერაციისა და ჯავშნების მართვისთვის.

## არქიტექტურული გადაწყვეტილებები

- **ორმაგი დაცვა გადაფარვისგან (Concurrency Safety):** ჯავშნის შექმნისა და დადასტურებისას სერვისის ფენა ტრანზაქციაში `select_for_update()`-ით ბლოკავს ნომრის ჩანაწერს, ხოლო PostgreSQL-ის დონეზე `ExclusionConstraint` (`btree_gist`, `[)` date range) გამორიცხავს ერთ ნომერზე გადაფარულ `confirmed` ჯავშნებს ნებისმიერი ჩაწერის გზით.
- **ბიზნეს-წესების დაცვა ბაზის დონეზე:** case-insensitive უნიკალური ელფოსტა (`UniqueConstraint(Lower('email'))`), ნომრის ფიქსირებული ტევადობის `CheckConstraint`, ფასების დადებითობისა და გაუქმების დროის შესაბამისობის `CheckConstraint`-ები.
- **ტრანზაქციულად უსაფრთხო გვერდითი ეფექტები:** შეცვლილი/წაშლილი მედია ფაილების გასუფთავება დისკიდან და ელფოსტის შეტყობინებები სრულდება `transaction.on_commit()`-ში, რათა rollback-ის შემთხვევაში მონაცემები არ დაირღვეს.
- **ზუსტი ფასის გამოთვლა:** ბექენდში ფასი ფიქსირდება `Decimal`-ით ჯავშნის შექმნის მომენტში, ხოლო ფრონტენდში ჯამი ითვლება `BigInt`-ით (თეთრებში), მცურავი წერტილის ცდომილების გარეშე.
- **როლების გამიჯვნა:** `IsSiteUser` permission მკაცრად მიჯნავს საიტის მომხმარებლებსა და `is_staff` ადმინებს. მფლობელი ვერ დაჯავშნის საკუთარ სასტუმროს; გამოქვეყნებული სასტუმროს შინაარსის შეცვლა აბრუნებს მას `pending` მოდერაციაზე, ხოლო `is_active` გადართვა სტატუსს არ ცვლის.

## ჯავშნის წესები

- საიტიდან გაგზავნილი მოთხოვნა იწყება `pending` სტატუსით; ერთ მომხმარებელს იმავე ნომერზე გადაფარული დუბლიკატი `pending` მოთხოვნის გაგზავნა ეზღუდება.
- კალენდარში ღამეებს იკავებს მხოლოდ `confirmed` ჯავშანი. გასვლის დღე (`check_out`) თავისუფალია ახალი სტუმრის შესასვლელად.
- ჯავშნის გაუქმება დასაშვებია მხოლოდ შესვლის დღემდე (`check_in > today`, `Asia/Tbilisi`).

## გაშვება Docker-ით (რეკომენდებული)

```powershell
docker compose up --build -d
docker compose exec backend python manage.py seed_demo
```

გახსენი:
- საიტი: [http://localhost:8080](http://localhost:8080)
- API დოკუმენტაცია (Swagger): [http://localhost:8080/api/docs/](http://localhost:8080/api/docs/)
- Django Admin: [http://localhost:8080/admin/](http://localhost:8080/admin/)

დემო ანგარიშები (`seed_demo`-ს შემდეგ):
- **მფლობელი:** `demo_owner` / `DemoOwner!2026`
- **სტუმარი:** `demo_guest` / `DemoGuest!2026`

## ლოკალურად გაშვება (Docker-ის გარეშე)

საჭიროა Python 3.14+, Node.js 24+ და PostgreSQL 18+.

### 1. PostgreSQL და `.env`

შექმენი PostgreSQL ბაზა, მომხმარებელი და ჩართე `btree_gist` ექსტენშენი:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

*(სატესტო ბაზების ავტომატური შექმნისთვის მომხმარებელს მიანიჭე `CREATEDB` და ჩართე `btree_gist` `template1`-შიც.)*

დააკოპირე `.env.example` ფაილი `.env`-ად და შეავსე შენი ლოკალური მონაცემებით.

### 2. ბექენდი (Django)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python backend/manage.py migrate
python backend/manage.py seed_demo
python backend/manage.py runserver
```

### 3. ფრონტენდი (React + Vite)

ცალკე ტერმინალში:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

საიტი გაიხსნება [http://localhost:5173](http://localhost:5173), API დოკუმენტაცია — [http://127.0.0.1:8000/api/docs/](http://127.0.0.1:8000/api/docs/).

## ტესტები და შემოწმება

```powershell
# ბექენდი (PostgreSQL-ზე)
.\.venv\Scripts\python.exe backend\manage.py check
.\.venv\Scripts\python.exe backend\manage.py test accounts hotels bookings --verbosity=2

# ფრონტენდი
Set-Location frontend
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e
```

## API

ინტერაქტიული OpenAPI/Swagger დოკუმენტაცია ხელმისაწვდომია `/api/docs/` მისამართზე (`/api/schema/`).

| მეთოდი | მისამართი | დანიშნულება |
| --- | --- | --- |
| GET | `/api/schema/`, `/api/docs/` | OpenAPI სქემა და Swagger UI |
| GET, PATCH | `/api/auth/me/` | მიმდინარე ანგარიშის ნახვა და რედაქტირება |
| GET | `/api/auth/csrf/` | CSRF ტოკენის მიღება |
| POST | `/api/auth/register/`, `/api/auth/login/`, `/api/auth/logout/`, `/api/auth/password/` | რეგისტრაცია, შესვლა, გამოსვლა და პაროლის შეცვლა |
| GET | `/api/cities/`, `/api/amenities/` | ქალაქები (რაოდენობითა და ქავერით) და კეთილმოწყობების სია |
| GET | `/api/hotels/`, `/api/hotels/{id}/`, `/api/hotels/{id}/reviews/` | სასტუმროები (`city`, `search`, `amenities`, `sort`, `page`), დეტალები და შეფასებები |
| GET | `/api/rooms/`, `/api/rooms/{id}/`, `/api/rooms/{id}/availability/` | ნომრები (`city`, `hotel`, `search`, `amenities`, `guests`, `room_type`, `min_price`, `max_price`, `check_in`, `check_out`, `is_featured`, `sort`, `page`) და კალენდარი |
| GET, POST, DELETE | `/api/favorites/`, `/api/favorites/{hotel_id}/` | რჩეული სასტუმროების სია, დამატება და ამოღება |
| GET, POST | `/api/bookings/` | საკუთარი ჯავშნების სია (`city`, `page`) და ახალი მოთხოვნა |
| GET | `/api/bookings/incoming/`, `/api/bookings/analytics/` | მფლობელის შემოსული მოთხოვნები (`status`, `hotel`, `page`) და ანალიტიკა |
| POST | `/api/bookings/{id}/confirm/`, `/api/bookings/{id}/reject/`, `/api/bookings/{id}/cancel/`, `/api/bookings/{id}/review/` | დადასტურება, უარყოფა, გაუქმება და ვერიფიცირებული შეფასება |
| GET | `/api/bookings/{id}/voucher/` | დადასტურებული ჯავშნის PDF ვაუჩერი (`?lang=ka\|en`) |
| GET, POST | `/api/my/hotels/`, `/api/my/hotels/{hotel_id}/rooms/` | საკუთარი სასტუმროებისა და ნომრების სია და დამატება |
| PATCH | `/api/my/hotels/{id}/`, `/api/my/hotels/{hotel_id}/rooms/{room_id}/` | სასტუმროსა (`is_active` + მოდერაცია) და ნომრის რედაქტირება |
| PATCH | `/api/my/hotels/{hotel_id}/rooms/{room_id}/featured/` | გამორჩეული სტატუსის შეცვლა |
| GET, POST | `/api/my/hotels/{hotel_id}/photos/`, `/api/my/hotels/{hotel_id}/rooms/{room_id}/photos/` | გალერეის ფოტოების სია და ატვირთვა |
| GET, PATCH, DELETE | გალერეის მისამართი + `{photo_id}/` | ფოტოს ნახვა, აღწერისა/რიგითობის შეცვლა და წაშლა |
