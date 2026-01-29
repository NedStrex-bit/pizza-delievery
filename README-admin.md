# Pizza Delivery Admin

## Запуск (dev)
```bash
cd admin
cp .env.example .env
npm install
npm run dev
```

Admin доступен по адресу: http://localhost:5174/admin

## Auth endpoints
Ожидаемые эндпоинты:
- POST `/api/admin/auth/login` -> `{ access, refresh, user: { id, email, role } }`
- POST `/api/admin/auth/refresh` -> `{ access }`

Если backend использует другие endpoints, сделай адаптер в `admin/src/auth/AuthProvider.tsx` и `admin/src/api/client.ts`.

## Проверка
1) Открой `/admin/login`
2) Введи email + пароль
3) После логина редирект на `/admin/dashboard`
4) Проверь доступ по ролям:
   - operator: dashboard + orders
   - manager: dashboard + catalog + promos + settings
   - admin: все страницы + staff
