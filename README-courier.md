# Pizza Courier Panel

## Запуск (dev)
```bash
cd courier
cp .env.example .env
npm install
npm run dev
```

Courier доступен по адресу: http://localhost/courier

## Auth endpoints
- POST `/api/courier/auth/login` -> `{ access, refresh, user }`
- POST `/api/courier/auth/refresh` -> `{ access }`

## Проверка
1) Открой `/courier/login`
2) Введи email + пароль курьера
3) После логина редирект на `/courier/orders`
