# Pizza Delivery 

Стек: Django + DRF + PostgreSQL + Redis + JWT + drf-spectacular, React + TypeScript + React Router + React Query, Docker Compose, nginx.

## Быстрый старт
1. Скопируйте переменные окружения:

```bash
cp .env.example .env
```

2. Запустите все сервисы:

```bash
docker compose up --build
```

3. Откройте в браузере:
- UI: http://localhost
- API health: http://localhost/api/health
- API docs (Swagger): http://localhost/api/docs/
- Админка Django: http://localhost/django-admin/
- Admin SPA: http://localhost/admin/
- Courier SPA: http://localhost/courier/

## Продакшен настройки
- `DJANGO_SETTINGS_MODULE=pizza_backend.settings.prod`
- Укажите `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`
- Включите `DJANGO_SECURE_SSL_REDIRECT=1`, `DJANGO_CSRF_COOKIE_SECURE=1`, `DJANGO_SESSION_COOKIE_SECURE=1`
- Статика/медиа обслуживаются nginx контейнером через volumes

## Admin SPA
- Запуск (prod через nginx): `docker compose up --build`
- Вход: `/admin` (JWT логин через `/api/admin/auth/login`)
- .env (admin): `VITE_API_BASE=/api`
- Роли доступа: operator/manager/admin
- Прямые ссылки работают: например `http://localhost/admin/orders` (SPA fallback)

## Courier SPA
- Запуск (prod через nginx): `docker compose up --build`
- Вход: `/courier/login` (JWT логин через `/api/courier/auth/login`)
- .env (courier): `VITE_API_BASE=/api`

## CI
- GitHub Actions запускает backend тесты на push/PR (см. `.github/workflows/ci.yml`).

## Корзина (frontend)
1. Наполните меню:

```bash
docker compose exec backend python manage.py seed_catalog
```

2. Откройте `http://localhost`, выберите товар → «Добавить в корзину».
3. Перейдите в `/cart` и проверьте изменения количества/удаление/промокод.

## Оформление заказа (frontend)
1. Откройте `/checkout`, заполните форму и отправьте заказ.
2. После успешного оформления откроется `/order/:id`.
3. Для списка заказов перейдите в `/profile/orders` (нужен access token в localStorage).

## Операторские заказы
- Список: `GET /api/admin/orders?status=NEW` (только operator/admin)
- Смена статуса: `PATCH /api/admin/orders/{id}/status` с `{ "status": "COOKING" }`

## Команды
- Миграции (если нужно вручную):

```bash
docker compose exec backend python manage.py migrate
```

- Запуск тестов:

```bash
docker compose exec backend python manage.py test
```

- Создать суперпользователя:

```bash
docker compose exec backend python manage.py createsuperuser
```

- Наполнить демо-меню:

```bash
docker compose exec backend python manage.py seed_catalog
```

## Переменные окружения
- `.env.example` — общий список для docker-compose.
- `backend/.env.example` и `frontend/.env.example` — локальные шаблоны для сервисов.
