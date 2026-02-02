import { useEffect, useMemo, useState } from "react";
import { Route, Routes, Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addCartItem,
  applyPromocode,
  deleteCartItem,
  fetchMeAddresses,
  fetchCart,
  fetchCategories,
  fetchProduct,
  fetchProducts,
  fetchMyOrders,
  fetchOrder,
  createAddress,
  createOrder,
  updateCartItem,
  Address,
  loginUser,
  registerUser,
  ProductVariant,
  Topping
} from "./api";

function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category") || undefined;
  const { data: categories, isLoading: isCategoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories
  });
  const [activeCategory, setActiveCategory] = useState<string | undefined>(categoryParam);
  const initialCategory = categories?.[0]?.slug;
  const isAuthenticated = Boolean(localStorage.getItem("access_token"));
  const { data: products, isLoading: isProductsLoading, error } = useQuery({
    queryKey: ["products", activeCategory],
    queryFn: () => fetchProducts(activeCategory || categoryParam || initialCategory),
    enabled: !isCategoriesLoading
  });

  useEffect(() => {
    setActiveCategory(categoryParam);
  }, [categoryParam]);

  if (isCategoriesLoading || isProductsLoading) {
    return <p>Загружаем меню...</p>;
  }
  if (error) {
    return <p>Не удалось получить меню.</p>;
  }

  const placeholderStyle = (seed: string | number) => {
    const str = String(seed);
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) % 360;
    }
    const hue = hash;
    return {
      background: `linear-gradient(135deg, hsl(${hue} 60% 70%), hsl(${(hue + 40) % 360} 65% 55%))`
    } as React.CSSProperties;
  };

  return (
    <div className="menu-page">
      {!isAuthenticated && (
        <div className="auth-banner">
          <p>Войдите или зарегистрируйтесь, чтобы видеть историю заказов.</p>
          <div className="auth-actions">
            <Link to="/login">Войти</Link>
            <Link to="/register">Регистрация</Link>
          </div>
        </div>
      )}
      <section className="section">
        <h2>Часто заказывают</h2>
        <div className="featured-grid">
          <Link className="featured-card" to="/?category=pizzas">
            <div className="thumb">🍕</div>
            <div>
              <strong>Пепперони</strong>
              <div className="muted">от 279 ₽</div>
            </div>
          </Link>
          <Link className="featured-card" to="/?category=combo">
            <div className="thumb">🍕🍕</div>
            <div>
              <strong>Комбо 3 средних пиццы</strong>
              <div className="muted">
                <span className="old">1 699 ₽</span> 1 399 ₽
              </div>
            </div>
          </Link>
          <Link className="featured-card" to="/?category=drinks">
            <div className="thumb">🥤</div>
            <div>
              <strong>2 напитка</strong>
              <div className="muted">
                <span className="old">198 ₽</span> 149 ₽
              </div>
            </div>
          </Link>
        </div>
      </section>
      {/* Категории скрыты по просьбе */}
      <section className="section">
        <h2>{activeCategory ? categories?.find((c) => c.slug === activeCategory)?.name : "Пиццы"}</h2>
        <div className="grid cards">
        {products?.map((product) => (
          <div key={product.id} className="card product-card">
            {product.image ? (
              <img className="product-image" src={product.image} alt={product.name} />
            ) : (
              <div className="product-image" style={placeholderStyle(product.id)}>
                {product.name.slice(0, 1)}
              </div>
            )}
            <span className="badge">новинка</span>
            <h3>{product.name}</h3>
            <p>{product.description || "Классика дня"}</p>
            <div className="card-footer">
              <span className="price">от 389 ₽</span>
              <Link className="pill" to={`/product/${product.id}`}>
                Выбрать
              </Link>
            </div>
          </div>
        ))}
        {products?.length === 0 && <p>В этой категории пока нет товаров.</p>}
        </div>
      </section>
    </div>
  );
}

function calculateTotal(variant: ProductVariant | null, toppings: Topping[]) {
  const base = variant ? Number(variant.base_price) : 0;
  const addOns = toppings.reduce((acc, item) => acc + Number(item.price), 0);
  return (base + addOns).toFixed(2);
}

function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["product", id],
    queryFn: () => fetchProduct(id as string),
    enabled: Boolean(id)
  });

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [selectedToppings, setSelectedToppings] = useState<number[]>([]);
  const addMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      navigate("/cart");
    }
  });

  const heroPlaceholderStyle = useMemo(() => {
    const seed = data?.id ?? data?.name ?? "pizza";
    let hash = 0;
    const str = String(seed);
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) % 360;
    }
    const hue = hash;
    return {
      background: `linear-gradient(135deg, hsl(${hue} 60% 70%), hsl(${(hue + 40) % 360} 65% 55%))`
    } as React.CSSProperties;
  }, [data]);

  if (isLoading) {
    return <p>Загружаем товар...</p>;
  }
  if (error || !data) {
    return <p>Не удалось загрузить товар.</p>;
  }

  const selectedVariant = data.variants.find((variant) => variant.id === selectedVariantId) || data.variants[0] || null;
  const resolvedVariantId = selectedVariant?.id ?? null;
  const selectedToppingsData = data.toppings.filter((topping) => selectedToppings.includes(topping.id));
  const total = calculateTotal(selectedVariant, selectedToppingsData);

  const toggleTopping = (id: number) => {
    setSelectedToppings((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleAddToCart = () => {
    if (!resolvedVariantId || !selectedVariant) return;
    addMutation.mutate({ variant_id: resolvedVariantId, qty: 1, toppings: selectedToppings });
  };

  return (
    <div className="product">
      <button className="back" onClick={() => navigate(-1)}>
        ← Назад
      </button>
      <div className="product-layout">
        <div className="product-visual">
          {data.image ? (
            <img className="product-hero-image" src={data.image} alt={data.name} />
          ) : (
            <div className="product-hero-image placeholder-hero" style={heroPlaceholderStyle}>
              {data.name.slice(0, 1)}
            </div>
          )}
        </div>
        <div className="product-info">
          <h2>{data.name}</h2>
          <p className="product-meta">
            {selectedVariant ? `${selectedVariant.name} · ${selectedVariant.size} · ${selectedVariant.dough}` : "Выберите вариант"}
          </p>
          <p className="product-desc">{data.description}</p>

          <section>
            <h3>Размер и тесто</h3>
            <div className="variants">
              {data.variants.map((variant) => (
                <label key={variant.id} className={`variant-pill ${resolvedVariantId === variant.id ? "active" : ""}`}>
                  <input
                    type="radio"
                    name="variant"
                    checked={resolvedVariantId === variant.id}
                    onChange={() => setSelectedVariantId(variant.id)}
                  />
                  <span>
                    {variant.size} · {variant.dough}
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section>
            <h3>Добавить по вкусу</h3>
            <div className="toppings-grid">
              {data.toppings.map((topping) => (
                <label key={topping.id} className={`topping-card ${selectedToppings.includes(topping.id) ? "active" : ""}`}>
                  <input
                    type="checkbox"
                    checked={selectedToppings.includes(topping.id)}
                    onChange={() => toggleTopping(topping.id)}
                  />
                  <div className="topping-title">{topping.name}</div>
                  <div className="topping-price">{topping.price} ₽</div>
                </label>
              ))}
              {data.toppings.length === 0 && <p>Добавок нет.</p>}
            </div>
          </section>

          <div className="summary">
            <strong>Итого: {total} ₽</strong>
            <button disabled={!resolvedVariantId || addMutation.isPending} onClick={handleAddToCart}>
              {addMutation.isPending ? "Добавляем..." : "В корзину"}
            </button>
          </div>
          {addMutation.isError && <p>Ошибка: {addMutation.error?.message}</p>}
        </div>
      </div>
    </div>
  );
}

function CartPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["cart"], queryFn: fetchCart });
  const [promoCode, setPromoCode] = useState("");

  const updateMutation = useMutation({
    mutationFn: ({ id, qty }: { id: number; qty: number }) => updateCartItem(id, qty),
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCartItem(id),
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
    }
  });

  const promoMutation = useMutation({
    mutationFn: applyPromocode,
    onSuccess: (data) => {
      queryClient.setQueryData(["cart"], data);
    }
  });

  if (isLoading) {
    return <p>Загружаем корзину...</p>;
  }
  if (error || !data) {
    return <p>Не удалось загрузить корзину.</p>;
  }

  return (
    <div className="cart-page">
      <div>
        <h2>Корзина</h2>
        {data.items.length === 0 && <p>Корзина пуста.</p>}
        {data.items.map((item) => (
          <div key={item.id} className="cart-row">
            <div>
              <strong>{item.variant_name}</strong>
              <div className="muted">
                Добавки: {item.toppings_detail.length ? item.toppings_detail.map((t) => t.name).join(", ") : "нет"}
              </div>
              <div>{item.base_price} ₽</div>
            </div>
            <div className="cart-actions">
              <button
                onClick={() => updateMutation.mutate({ id: item.id, qty: Math.max(1, item.quantity - 1) })}
                disabled={updateMutation.isPending}
              >
                -
              </button>
              <span>{item.quantity}</span>
              <button onClick={() => updateMutation.mutate({ id: item.id, qty: item.quantity + 1 })} disabled={updateMutation.isPending}>
                +
              </button>
              <button onClick={() => deleteMutation.mutate(item.id)} disabled={deleteMutation.isPending}>
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <h3>Сумма</h3>
        <p>Подытог: {data.subtotal} ₽</p>
        <p>Добавки: {data.toppings_total} ₽</p>
        <p>Скидка: {data.discount} ₽</p>
        <p className="total">Итого: {data.total} ₽</p>

        <div className="promo">
          <input
            placeholder="Промокод"
            value={promoCode}
            onChange={(event) => setPromoCode(event.target.value)}
          />
          <button onClick={() => promoMutation.mutate(promoCode)} disabled={promoMutation.isPending || !promoCode}>
            {promoMutation.isPending ? "Применяем..." : "Применить"}
          </button>
        </div>
        {promoMutation.isError && <p>Ошибка: {promoMutation.error?.message}</p>}
        {data.message && <p>{data.message}</p>}
        {data.items.length > 0 && (
          <Link className="pill" to="/checkout">
            Оформить заказ
          </Link>
        )}
      </div>
    </div>
  );
}

function CheckoutPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: cart, isLoading: isCartLoading } = useQuery({ queryKey: ["cart"], queryFn: fetchCart });
  const isAuthenticated = Boolean(localStorage.getItem("access_token"));
  const { data: addresses, isLoading: isAddressesLoading } = useQuery({
    queryKey: ["addresses"],
    queryFn: fetchMeAddresses,
    enabled: isAuthenticated
  });
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [comment, setComment] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [newAddress, setNewAddress] = useState<Omit<Address, "id" | "created_at">>({
    city: "",
    street: "",
    house: "",
    apartment: "",
    entrance: "",
    floor: "",
    comment: ""
  });
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);

  const createAddressMutation = useMutation({
    mutationFn: createAddress,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["addresses"] });
      setSelectedAddressId(created.id);
      setShowNewAddressForm(false);
    }
  });

  const orderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      navigate(`/order/${order.id}`);
    }
  });

  if (isCartLoading) {
    return <p>Загружаем корзину...</p>;
  }
  if (!cart || cart.items.length === 0) {
    return <p>Корзина пуста. Добавьте товары перед оформлением.</p>;
  }

  const handleCreateAddress = () => {
    createAddressMutation.mutate(newAddress);
  };

  const resolveAddressSnapshot = () => {
    if (deliveryType === "pickup") return {};
    if (selectedAddressId && addresses) {
      const selected = addresses.find((address) => address.id === selectedAddressId);
      if (selected) {
        const { id, created_at, ...rest } = selected;
        return rest;
      }
    }
    return newAddress;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    orderMutation.mutate({
      contact_name: contactName,
      contact_phone: contactPhone,
      contact_email: contactEmail,
      delivery_type: deliveryType,
      address_snapshot: resolveAddressSnapshot(),
      comment
    });
  };

  return (
    <form className="checkout" onSubmit={handleSubmit}>
      <div>
        <h2>Оформление заказа</h2>
        <div className="form-grid">
          <input required placeholder="Имя" value={contactName} onChange={(event) => setContactName(event.target.value)} />
          <input placeholder="Телефон" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} />
          <input placeholder="Email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} />
        </div>

        <div className="form-row">
          <label>
            <input
              type="radio"
              checked={deliveryType === "delivery"}
              onChange={() => setDeliveryType("delivery")}
            />
            Доставка
          </label>
          <label>
            <input type="radio" checked={deliveryType === "pickup"} onChange={() => setDeliveryType("pickup")} />
            Самовывоз
          </label>
        </div>

        {deliveryType === "delivery" && (
          <div className="address-block">
            {isAuthenticated && (
              <>
                <h4>Выберите адрес</h4>
                {isAddressesLoading && <p>Загружаем адреса...</p>}
                {addresses?.map((address) => (
                  <label key={address.id} className="address-choice">
                    <input
                      type="radio"
                      checked={selectedAddressId === address.id}
                      onChange={() => setSelectedAddressId(address.id)}
                    />
                    <span>
                      {address.city}, {address.street} {address.house}
                    </span>
                  </label>
                ))}
                <button type="button" className="ghost" onClick={() => setShowNewAddressForm((prev) => !prev)}>
                  {showNewAddressForm ? "Скрыть форму" : "Добавить новый адрес"}
                </button>
              </>
            )}

            {(showNewAddressForm || !isAuthenticated) && (
              <div className="form-grid">
                <input
                  placeholder="Город"
                  value={newAddress.city}
                  onChange={(event) => setNewAddress({ ...newAddress, city: event.target.value })}
                />
                <input
                  placeholder="Улица"
                  value={newAddress.street}
                  onChange={(event) => setNewAddress({ ...newAddress, street: event.target.value })}
                />
                <input
                  placeholder="Дом"
                  value={newAddress.house}
                  onChange={(event) => setNewAddress({ ...newAddress, house: event.target.value })}
                />
                <input
                  placeholder="Квартира"
                  value={newAddress.apartment}
                  onChange={(event) => setNewAddress({ ...newAddress, apartment: event.target.value })}
                />
                <input
                  placeholder="Подъезд"
                  value={newAddress.entrance}
                  onChange={(event) => setNewAddress({ ...newAddress, entrance: event.target.value })}
                />
                <input
                  placeholder="Этаж"
                  value={newAddress.floor}
                  onChange={(event) => setNewAddress({ ...newAddress, floor: event.target.value })}
                />
                <input
                  placeholder="Комментарий"
                  value={newAddress.comment}
                  onChange={(event) => setNewAddress({ ...newAddress, comment: event.target.value })}
                />
              </div>
            )}

            {showNewAddressForm && isAuthenticated && (
              <button type="button" className="ghost" onClick={handleCreateAddress} disabled={createAddressMutation.isPending}>
                {createAddressMutation.isPending ? "Сохраняем..." : "Сохранить адрес"}
              </button>
            )}
          </div>
        )}

        <textarea placeholder="Комментарий" value={comment} onChange={(event) => setComment(event.target.value)} />
      </div>

      <div className="cart-summary">
        <h3>Сумма</h3>
        <p>Подытог: {cart.subtotal} ₽</p>
        <p>Добавки: {cart.toppings_total} ₽</p>
        <p>Скидка: {cart.discount} ₽</p>
        <p className="total">Итого: {cart.total} ₽</p>
        <button type="submit" disabled={orderMutation.isPending}>
          {orderMutation.isPending ? "Оформляем..." : "Оформить заказ"}
        </button>
        {orderMutation.isError && <p>Ошибка: {orderMutation.error?.message}</p>}
      </div>
    </form>
  );
}

function OrderDetailPage() {
  const { id } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder(id as string),
    enabled: Boolean(id)
  });

  if (isLoading) {
    return <p>Загружаем заказ...</p>;
  }
  if (error || !data) {
    return <p>Не удалось загрузить заказ. Требуется авторизация.</p>;
  }

  return (
    <div className="order-detail">
      <h2>Заказ №{data.id}</h2>
      <p>Статус: {data.status}</p>
      <p>Сумма: {data.total} ₽</p>
      <h3>Состав</h3>
      {data.items.map((item) => (
        <div key={item.id} className="order-item">
          <strong>{item.product_name_snapshot}</strong>
          <div className="muted">{item.variant_label_snapshot}</div>
          <div>
            Добавки: {item.toppings_snapshot.length ? item.toppings_snapshot.map((t) => t.name).join(", ") : "нет"}
          </div>
          <div>
            {item.quantity} × {item.base_price_snapshot} ₽ = {item.line_total} ₽
          </div>
        </div>
      ))}
      <h3>История статусов</h3>
      {data.status_history.map((history) => (
        <div key={history.id} className="muted">
          {history.status} · {new Date(history.created_at).toLocaleString()}
        </div>
      ))}
    </div>
  );
}

function ProfileOrdersPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["my-orders"], queryFn: fetchMyOrders });

  if (isLoading) {
    return <p>Загружаем заказы...</p>;
  }
  if (error || !data) {
    return <p>Не удалось загрузить список заказов.</p>;
  }

  return (
    <div className="orders-list">
      <h2>Мои заказы</h2>
      {data.length === 0 && <p>Заказов пока нет.</p>}
      {data.map((order) => (
        <div key={order.id} className="order-card">
          <div>
            <strong>Заказ №{order.id}</strong>
            <div className="muted">{new Date(order.created_at).toLocaleString()}</div>
          </div>
          <div>
            <div>Статус: {order.status}</div>
            <div>Сумма: {order.total} ₽</div>
          </div>
          <Link to={`/order/${order.id}`}>Открыть</Link>
        </div>
      ))}
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const isAuthenticated = Boolean(localStorage.getItem("access_token"));
  if (!isAuthenticated) {
    return (
      <div>
        <p>Требуется авторизация, чтобы открыть этот раздел.</p>
        <Link to="/login">Войти</Link>
      </div>
    );
  }
  return children;
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (data) => {
      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);
      navigate("/profile/orders");
    }
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    mutation.mutate({ email, password });
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h2>Вход</h2>
      <input required placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input
        required
        type="password"
        placeholder="Пароль"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Входим..." : "Войти"}
      </button>
      {mutation.isError && <p>Ошибка: {mutation.error?.message}</p>}
      <p>
        Нет аккаунта? <Link to="/register">Регистрация</Link>
      </p>
    </form>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: registerUser,
    onSuccess: () => {
      navigate("/login");
    }
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    mutation.mutate({ email, password, phone });
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h2>Регистрация</h2>
      <input required placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <input placeholder="Телефон" value={phone} onChange={(event) => setPhone(event.target.value)} />
      <input
        required
        type="password"
        placeholder="Пароль"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Создаем..." : "Зарегистрироваться"}
      </button>
      {mutation.isError && <p>Ошибка: {mutation.error?.message}</p>}
      <p>
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </form>
  );
}

export default function App() {
  const { data: cartData } = useQuery({ queryKey: ["cart"], queryFn: fetchCart });
  const cartCount = cartData?.items.length ?? 0;
  const isAuthenticated = Boolean(localStorage.getItem("access_token"));
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const categoryParam = params.get("category");
  const isMenuPage = location.pathname === "/";
  const activeCategory = isMenuPage ? categoryParam || "pizzas" : null;
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/");
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <div className="logo">
            <img src="/logo.png" alt="Pizza Delivery" />
          </div>
          <div>
            <h1>Pizza Delivery</h1>
            <p>Теплая пицца за 30 минут</p>
          </div>
        </div>
        <nav className="top-nav">
          <Link to="/?category=pizzas" className={activeCategory === "pizzas" ? "active-link" : ""}>
            Пиццы
          </Link>
          <Link to="/?category=combo" className={activeCategory === "combo" ? "active-link" : ""}>
            Комбо
          </Link>
          <Link to="/?category=snacks" className={activeCategory === "snacks" ? "active-link" : ""}>
            Закуски
          </Link>
          <Link to="/?category=coffee" className={activeCategory === "coffee" ? "active-link" : ""}>
            Кофе
          </Link>
          <Link to="/?category=drinks" className={activeCategory === "drinks" ? "active-link" : ""}>
            Напитки
          </Link>
          <Link to="/?category=desserts" className={activeCategory === "desserts" ? "active-link" : ""}>
            Десерты
          </Link>
          <Link to="/profile/orders">Мои заказы</Link>
          {!isAuthenticated && <Link to="/login">Вход</Link>}
          {isAuthenticated && (
            <button className="link-button" type="button" onClick={handleLogout}>
              Выйти
            </button>
          )}
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? "Светлая тема" : "Тёмная тема"}
          </button>
          <Link to="/cart" className="cart-pill">
            Корзина · {cartCount}
          </Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:id" element={<OrderDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/profile/orders"
            element={
              <ProtectedRoute>
                <ProfileOrdersPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
