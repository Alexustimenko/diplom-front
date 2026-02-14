"use client";

import { useEffect, useMemo, useState } from "react";
import { clearCart, getCart, incQty, removeFromCart, type CartLine } from "../../lib/cart";
import api from "../../lib/api";





const Cart: React.FC = () => {
    const [items, setItems] = useState<CartLine[]>([]);
    const [quantities, setQuantities] = useState<Record<number, number>>({});


    const [deliveryType, setDeliveryType] = useState<
        "pickup" | "courier-minsk" | "delivery-belarus"
    >("pickup");
    const [region, setRegion] = useState("");
    const [city, setCity] = useState("");
    const [address, setAddress] = useState("");

    const [orderSending, setOrderSending] = useState(false);
    const [orderError, setOrderError] = useState<string | null>(null);
    const [orderOk, setOrderOk] = useState<string | null>(null);


    const [paymentType, setPaymentType] = useState<
        "card-receive" | "cash-receive" | "card-invoice" | "erip"
    >("card-receive");
    const reload = () => {
        const cart = getCart();
        setItems(cart.items);
        setQuantities(cart.quantities);
    };

    useEffect(() => {
        reload();

        const onChange = () => reload();
        const onStorage = (e: StorageEvent) => {
            if (e.key === "rolmark_cart_v1") reload();
        };

        window.addEventListener("cart:change", onChange);
        window.addEventListener("storage", onStorage);

        return () => {
            window.removeEventListener("cart:change", onChange);
            window.removeEventListener("storage", onStorage);
        };
    }, []);


    const handleChangeQty = (id: number, delta: number) => {
        incQty(id, delta);
    };

    const handleRemove = (id: number) => {
        removeFromCart(id);
    };




    const total = useMemo(
        () =>
            items.reduce(
                (sum, item) => sum + item.price * (quantities[item.id] ?? 1),
                0
            ),
        [items, quantities]
    );

    // доставка: для Минска до 140 — 10р, от 140 и выше — бесплатно
    const deliveryCost =
        deliveryType === "courier-minsk" && total < 140 ? 10 : 0;

    const deliveryLabel =
        deliveryType === "courier-minsk"
            ? "Доставка по Минску:"
            : "Доставка:";

    const deliveryText =
        deliveryType === "pickup"
            ? "0 р."
            : deliveryType === "courier-minsk"
                ? total < 140
                    ? "10 р."
                    : "бесплатно"
                : "—"; // Беларусь — прочерк

    const grandTotal = total + deliveryCost;
    const submitOrder = async () => {
        try {
            setOrderError(null);
            setOrderOk(null);

            if (!items || items.length === 0) {
                setOrderError("Корзина пуста.");
                return;
            }

            const addr = [region.trim(), city.trim(), address.trim()]
                .filter(Boolean)
                .join(", ");

            if (!addr) {
                setOrderError("Заполните Регион, Город и Адрес.");
                return;
            }

            setOrderSending(true);

            const payload = {
                user: { user_id: 3 },
                status: "NEW",
                total_amount: Number((grandTotal).toFixed(2)),
                delivery_address: addr,
            };

            await api.post("/orders/create", payload);

            setOrderOk("Заказ оформлен!");
            clearCart();
            reload(); // важно: обновить экран после очистки

            setRegion("");
            setCity("");
            setAddress("");
        } catch (e) {
            console.error(e);
            setOrderError("Не удалось оформить заказ. Проверь backend: POST /orders/create");
        } finally {
            setOrderSending(false);
        }
    };


    return (
        <div className="v19-page py-5">
            <div className="container v19-container">
                {/* Заголовок */}
                <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
                    <div>
                        <div className="v19-kicker">✦ Салонная корзина ✦</div>
                        <h1 className="v19-title mb-1">Ваш заказ</h1>

                    </div>

                    <div className="v19-seal d-none d-md-flex" aria-hidden="true">
                        ROLMARK
                    </div>
                </div>

                {/* Верхняя часть: таблица товаров + блок "Ваш заказ" */}
                <div className="row g-4">
                    {/* Таблица товаров */}
                    <div className="col-12 col-lg-9">
                        <div className="v19-card">
                            <div className="v19-cardhead">
                                <span>Товары в заказе</span>
                            </div>

                            {/* Заголовок колонок */}
                            <div className="v19-gridhead d-none d-md-grid">
                                <span>Наименование</span>
                                <span className="text-center">Стоимость</span>
                                <span className="text-center">Количество / Итого</span>
                                <span />
                            </div>

                            {/* Строки товаров */}
                            <div className="v19-lines">
                                {items.map((item) => (
                                    <div key={item.id} className="v19-line">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="v19-thumb" aria-hidden="true">
                                                <div className="v19-thumb-inner" />
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="v19-itemname">{item.name}</div>
                                                <div className="v19-itemhint">Артикул: #{item.id}</div>
                                            </div>
                                        </div>

                                        <div className="text-md-center">
                                            <span className="v19-price">{item.price} р.</span>
                                        </div>

                                        <div className="d-flex flex-column align-items-md-center gap-2">
                                            <div className="d-flex align-items-center gap-2 justify-content-md-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleChangeQty(item.id, -1)}
                                                    className="btn btn-sm v19-qtybtn"
                                                >
                                                    −
                                                </button>

                                                <span className="v19-qtypill">
                                                    {quantities[item.id] ?? 1}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() => handleChangeQty(item.id, 1)}
                                                    className="btn btn-sm v19-qtybtn"
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <div className="v19-linetotal">
                                                {(item.price * (quantities[item.id] ?? 1)).toFixed(0)} р.
                                            </div>
                                        </div>

                                        <div className="text-end">
                                            <button
                                                type="button"
                                                onClick={() => handleRemove(item.id)}
                                                className="btn btn-sm v19-trash"
                                                aria-label="Удалить"
                                            >
                                                🗑
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Блок "Ваш заказ" */}
                    <div className="col-12 col-lg-3">
                        <aside className="v19-card">
                            <div className="v19-cardhead">
                                <span>Ваш заказ</span>
                            </div>

                            <div className="p-4">
                                <div className="v19-mini">
                                    <div className="d-flex justify-content-between">
                                        <span>Итого:</span>
                                        <span className="v19-mini-val">{total.toFixed(0)} р.</span>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                        <span>{deliveryLabel}</span>
                                        <span className="v19-mini-val">{deliveryText}</span>
                                    </div>

                                    <div className="v19-dash my-3" />

                                    <div className="d-flex justify-content-between align-items-baseline">
                                        <span className="v19-mini-strong">Всего:</span>
                                        <span className="v19-mini-strong">{grandTotal.toFixed(0)} р.</span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-sm v19-btn-seal px-4"
                                    onClick={submitOrder}
                                    disabled={orderSending}
                                >
                                    {orderSending ? "Оформляем..." : "Заказать"}
                                </button>

                                {orderError && <div style={{ color: "crimson", marginTop: 10 }}>{orderError}</div>}
                                {orderOk && <div style={{ color: "green", marginTop: 10 }}>{orderOk}</div>}


                                <div className="v19-mini-note mt-3">
                                    ✦ Доставка по Минску бесплатна при заказе от 140 р.
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>

                {/* Информация о доставке */}
                <section className="v19-card mt-4">
                    <div className="v19-cardhead">
                        <span>Информация о доставке</span>
                    </div>

                    <div className="p-4 p-md-5">
                        <h2 className="v19-section-title mb-3">Сведения о покупателе</h2>

                        {/* Покупатель */}
                        <div className="d-flex flex-wrap align-items-center gap-3 v19-text">
                            <span className="v19-strong">Покупатель:</span>
                            <label className="form-check v19-check mb-0">
                                <input type="radio" name="buyerType" defaultChecked className="form-check-input" />
                                <span className="form-check-label">Физлицо</span>
                            </label>
                            <label className="form-check v19-check mb-0">
                                <input type="radio" name="buyerType" className="form-check-input" />
                                <span className="form-check-label">Юрлицо</span>
                            </label>
                        </div>

                        {/* ФИО / Email / Телефон */}
                        <div className="row g-3 mt-2">
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">ФИО</label>
                                <input className="form-control form-control-sm v19-input" />
                            </div>
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">Email</label>
                                <input className="form-control form-control-sm v19-input" />
                            </div>
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">Телефон</label>
                                <input className="form-control form-control-sm v19-input" />
                            </div>
                        </div>

                        {/* Регион / Город / Адрес */}
                        <div className="row g-3 mt-1">
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">Регион/Область</label>
                                <input
                                    className="form-control form-control-sm v19-input"
                                    value={region}
                                    onChange={(e) => setRegion(e.target.value)}
                                />

                            </div>
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">Город</label>
                                <input
                                    className="form-control form-control-sm v19-input"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                />

                            </div>
                            <div className="col-12 col-md-4">
                                <label className="form-label v19-label">Адрес</label>
                                <input
                                    className="form-control form-control-sm v19-input"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />

                            </div>
                        </div>

                        {/* Способ доставки */}
                        <div className="mt-4">
                            <div className="v19-section-title mb-2">Способ доставки</div>
                            <div className="d-flex flex-column gap-2 v19-text">
                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="deliveryType"
                                        value="pickup"
                                        checked={deliveryType === "pickup"}
                                        onChange={() => setDeliveryType("pickup")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">Самовывоз</span>
                                </label>

                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="deliveryType"
                                        value="courier-minsk"
                                        checked={deliveryType === "courier-minsk"}
                                        onChange={() => setDeliveryType("courier-minsk")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">Доставка курьером по Минску</span>
                                </label>

                                <div>
                                    <label className="form-check v19-check mb-0">
                                        <input
                                            type="radio"
                                            name="deliveryType"
                                            value="delivery-belarus"
                                            checked={deliveryType === "delivery-belarus"}
                                            onChange={() => setDeliveryType("delivery-belarus")}
                                            className="form-check-input"
                                        />
                                        <span className="form-check-label">Доставка по Беларуси</span>
                                    </label>

                                    {deliveryType === "delivery-belarus" && (
                                        <div className="v19-hint mt-1 ms-4">
                                            Стоимость доставки уточняйте у менеджера по телефону{" "}
                                            +375 (29) 351 45 50 или +375 (29) 751 45 50
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Способ оплаты */}
                        <div className="mt-4">
                            <div className="v19-section-title mb-2">Способ оплаты</div>

                            <div className="d-flex flex-column gap-2 v19-text">
                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="paymentType"
                                        value="card-receive"
                                        checked={paymentType === "card-receive"}
                                        onChange={() => setPaymentType("card-receive")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">Картой при получении</span>
                                </label>

                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="paymentType"
                                        value="cash-receive"
                                        checked={paymentType === "cash-receive"}
                                        onChange={() => setPaymentType("cash-receive")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">Наличными при получении</span>
                                </label>

                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="paymentType"
                                        value="card-invoice"
                                        checked={paymentType === "card-invoice"}
                                        onChange={() => setPaymentType("card-invoice")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">Картой на расчетный счет</span>
                                </label>

                                <label className="form-check v19-check mb-0">
                                    <input
                                        type="radio"
                                        name="paymentType"
                                        value="erip"
                                        checked={paymentType === "erip"}
                                        onChange={() => setPaymentType("erip")}
                                        className="form-check-input"
                                    />
                                    <span className="form-check-label">ЕРИП</span>
                                </label>
                            </div>
                        </div>

                        {/* Комментарий */}
                        <div className="mt-4">
                            <label className="form-label v19-label">Комментарий</label>
                            <textarea className="form-control form-control-sm v19-input" style={{ minHeight: 120 }} />
                        </div>

                        {/* Кнопка */}
                        <div className="mt-4">
                            <button
                                type="button"
                                className="btn btn-sm v19-btn-seal px-4"
                                onClick={submitOrder}
                                disabled={orderSending}
                            >
                                {orderSending ? "Оформляем..." : "Заказать"}
                            </button>

                            {orderError && <div style={{ color: "crimson", marginTop: 10 }}>{orderError}</div>}
                            {orderOk && <div style={{ color: "green", marginTop: 10 }}>{orderOk}</div>}

                        </div>
                    </div>
                </section>
            </div>

            <style jsx global>{`
                @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Cormorant+Garamond:wght@400;600;700&display=swap");

                /* ====== Мягкая красно-белая “бумага” XIX века ====== */
                .v19-page {
                    min-height: 100vh;
                    font-family: "Cormorant Garamond", "Times New Roman", serif;
                    color: rgba(33, 15, 18, 0.92);
                    background:
                        radial-gradient(1200px 800px at 12% 6%, rgba(185, 76, 92, 0.14), transparent 60%),
                        radial-gradient(900px 650px at 92% 10%, rgba(185, 76, 92, 0.10), transparent 62%),
                        radial-gradient(1100px 800px at 50% 115%, rgba(111, 31, 42, 0.08), transparent 58%),
                        linear-gradient(180deg, #fbf6f0, #fffaf6);
                    position: relative;
                }

                /* “бумажная” фактура без картинок */
                .v19-page::before {
                    content: "";
                    position: fixed;
                    inset: 0;
                    pointer-events: none;
                    background:
                        radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.35), transparent 45%),
                        radial-gradient(circle at 80% 30%, rgba(255, 255, 255, 0.25), transparent 45%),
                        repeating-radial-gradient(circle at 30% 40%, rgba(111, 31, 42, 0.03) 0 1px, transparent 1px 9px);
                    mix-blend-mode: multiply;
                    opacity: 0.35;
                }

                .v19-container {
                    position: relative;
                    z-index: 1;
                }

                .v19-kicker {
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    letter-spacing: 0.12em;
                    text-transform: uppercase;
                    font-size: 0.85rem;
                    color: rgba(111, 31, 42, 0.78);
                }

                .v19-title {
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    letter-spacing: 0.03em;
                    position: relative;
                    display: inline-block;
                }

                .v19-title::after {
                    content: "";
                    position: absolute;
                    left: 0;
                    right: 0;
                    bottom: -10px;
                    height: 1px;
                    background: linear-gradient(90deg, transparent, rgba(111, 31, 42, 0.26), transparent);
                }

                .v19-sub {
                    margin-top: 16px;
                    font-weight: 700;
                    color: rgba(33, 15, 18, 0.66);
                }

                /* декоративная “печать” */
                .v19-seal {
                    width: 84px;
                    height: 84px;
                    border-radius: 999px;
                    display: grid;
                    place-items: center;
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    letter-spacing: 0.10em;
                    color: rgba(255, 248, 243, 0.92);
                    background:
                        radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.20), transparent 55%),
                        linear-gradient(135deg, rgba(185, 76, 92, 0.92), rgba(111, 31, 42, 0.98));
                    box-shadow: 0 18px 36px rgba(20, 8, 12, 0.16);
                    border: 1px solid rgba(255, 255, 255, 0.20);
                }

                /* Карточки */
                .v19-card {
                    border-radius: 22px;
                    background:
                        radial-gradient(circle at 18% 10%, rgba(185, 76, 92, 0.12), transparent 55%),
                        rgba(255, 255, 255, 0.66);
                    box-shadow:
                        0 18px 44px rgba(20, 8, 12, 0.10),
                        0 0 0 1px rgba(111, 31, 42, 0.10);
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    outline: 3px solid rgba(111, 31, 42, 0.06);
                    outline-offset: -12px;
                    backdrop-filter: blur(6px);
                    overflow: hidden;
                }

                .v19-cardhead {
                    padding: 14px 16px;
                    background: linear-gradient(180deg, rgba(250, 230, 232, 0.55), rgba(255, 255, 255, 0.0));
                    border-bottom: 1px solid rgba(111, 31, 42, 0.12);
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    letter-spacing: 0.10em;
                    text-transform: uppercase;
                    color: rgba(111, 31, 42, 0.86);
                }

                /* Заголовки таблицы */
                .v19-gridhead {
                    display: grid;
                    grid-template-columns: 2fr 1fr 1fr 56px;
                    gap: 12px;
                    padding: 12px 16px;
                    font-size: 0.82rem;
                    font-weight: 900;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    color: rgba(33, 15, 18, 0.62);
                    border-bottom: 1px solid rgba(111, 31, 42, 0.10);
                }

                .v19-lines {
                    display: flex;
                    flex-direction: column;
                }

                .v19-line {
                    display: grid;
                    grid-template-columns: 2fr 1fr 1fr 56px;
                    gap: 12px;
                    padding: 16px 16px;
                    border-bottom: 1px dashed rgba(111, 31, 42, 0.14);
                    align-items: center;
                }

                @media (max-width: 767px) {
                    .v19-line {
                        grid-template-columns: 1fr;
                        gap: 10px;
                    }
                    .v19-gridhead {
                        display: none;
                    }
                }

                /* “портретная” миниатюра */
                .v19-thumb {
                    width: 60px;
                    height: 60px;
                    border-radius: 18px;
                    background: rgba(255, 255, 255, 0.62);
                    box-shadow: 0 12px 26px rgba(20, 8, 12, 0.08);
                    position: relative;
                    overflow: hidden;
                    flex: 0 0 auto;
                }

                .v19-thumb-inner {
                    position: absolute;
                    inset: 7px;
                    border-radius: 14px;
                    background: linear-gradient(135deg, rgba(185, 76, 92, 0.20), rgba(255, 255, 255, 0.75));
                    border: 1px solid rgba(255, 248, 243, 0.68);
                    outline: 3px solid rgba(111, 31, 42, 0.10);
                    outline-offset: -7px;
                }

                .v19-itemname {
                    font-weight: 800;
                    color: rgba(33, 15, 18, 0.92);
                }

                .v19-itemhint {
                    font-weight: 700;
                    font-size: 0.88rem;
                    color: rgba(33, 15, 18, 0.58);
                }

                .v19-price {
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    color: rgba(111, 31, 42, 0.88);
                    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
                }

                /* Количество */
                .v19-qtybtn {
                    width: 34px;
                    height: 34px;
                    padding: 0;
                    border-radius: 999px;
                    border: 1px solid rgba(111, 31, 42, 0.18);
                    background: rgba(255, 255, 255, 0.70);
                    font-weight: 900;
                    color: rgba(33, 15, 18, 0.92);
                    box-shadow: 0 10px 20px rgba(20, 8, 12, 0.06);
                }

                .v19-qtybtn:hover {
                    background: rgba(255, 255, 255, 0.86);
                    border-color: rgba(111, 31, 42, 0.24);
                    transform: translateY(-1px);
                }

                .v19-qtypill {
                    min-width: 46px;
                    text-align: center;
                    padding: 6px 10px;
                    border-radius: 999px;
                    border: 1px solid rgba(111, 31, 42, 0.16);
                    background: rgba(255, 250, 246, 0.82);
                    font-weight: 900;
                    color: rgba(33, 15, 18, 0.90);
                    box-shadow: 0 12px 26px rgba(20, 8, 12, 0.06);
                }

                .v19-linetotal {
                    font-weight: 900;
                    color: rgba(33, 15, 18, 0.80);
                }

                /* Удалить */
                .v19-trash {
                    border-radius: 16px;
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    background: rgba(255, 255, 255, 0.60);
                    box-shadow: 0 12px 20px rgba(20, 8, 12, 0.06);
                }

                .v19-trash:hover {
                    background: rgba(255, 255, 255, 0.80);
                    border-color: rgba(111, 31, 42, 0.20);
                    transform: translateY(-1px);
                }

                /* Итоги */
                .v19-mini {
                    font-weight: 800;
                    color: rgba(33, 15, 18, 0.74);
                }

                .v19-mini-val {
                    font-weight: 900;
                    color: rgba(33, 15, 18, 0.90);
                }

                .v19-mini-strong {
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    color: rgba(111, 31, 42, 0.90);
                    font-size: 1.12rem;
                }

                .v19-mini-note {
                    font-weight: 800;
                    color: rgba(33, 15, 18, 0.60);
                }

                .v19-dash {
                    height: 1px;
                    background: linear-gradient(90deg, transparent, rgba(111, 31, 42, 0.24), transparent);
                }

                /* Формы */
                .v19-section-title {
                    font-family: "Playfair Display", serif;
                    font-weight: 700;
                    letter-spacing: 0.10em;
                    text-transform: uppercase;
                    color: rgba(111, 31, 42, 0.84);
                    font-size: 0.9rem;
                }

                .v19-label {
                    font-weight: 900;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                    font-size: 0.82rem;
                    color: rgba(111, 31, 42, 0.84);
                }

                .v19-input {
                    border-radius: 16px;
                    border: 1px solid rgba(111, 31, 42, 0.16);
                    background: rgba(255, 250, 246, 0.86);
                    box-shadow: 0 12px 26px rgba(20, 8, 12, 0.06);
                }

                .v19-input:focus {
                    border-color: rgba(185, 76, 92, 0.28);
                    box-shadow:
                        0 0 0 0.2rem rgba(185, 76, 92, 0.12),
                        0 12px 26px rgba(20, 8, 12, 0.06);
                }

                .v19-text {
                    font-weight: 700;
                    color: rgba(33, 15, 18, 0.72);
                }

                .v19-strong {
                    font-weight: 900;
                }

                .v19-check .form-check-input {
                    border-color: rgba(111, 31, 42, 0.22);
                }

                .v19-check .form-check-input:checked {
                    background-color: rgba(185, 76, 92, 0.92);
                    border-color: rgba(185, 76, 92, 0.92);
                }

                .v19-hint {
                    font-weight: 700;
                    color: rgba(33, 15, 18, 0.68);
                }

                /* Кнопка “печать” */
                .v19-btn-seal {
                    border-radius: 16px;
                    border: 1px solid rgba(255, 255, 255, 0.22);
                    color: #fff8f3;
                    font-weight: 900;
                    letter-spacing: 0.10em;
                    text-transform: uppercase;
                    background:
                        radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.22), transparent 56%),
                        linear-gradient(135deg, rgba(185, 76, 92, 0.92), rgba(111, 31, 42, 0.98));
                    box-shadow:
                        0 18px 36px rgba(20, 8, 12, 0.16),
                        0 0 0 2px rgba(111, 31, 42, 0.10);
                    position: relative;
                    overflow: hidden;
                    padding: 10px 14px;
                }

                .v19-btn-seal::after {
                    content: "";
                    position: absolute;
                    inset: -40%;
                    background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.22), transparent 55%);
                    transform: rotate(18deg);
                    opacity: 0.45;
                    pointer-events: none;
                }

                .v19-btn-seal:hover {
                    filter: saturate(1.03);
                    transform: translateY(-1px);
                }
            `}</style>
        </div>
    );
};

export default Cart;
