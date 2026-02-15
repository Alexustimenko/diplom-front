"use client";

import React, { useState } from "react";
import api from "@/lib/api";

const RegisterForm: React.FC = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [passwordRepeat, setPasswordRepeat] = useState("");

    const [customerType, setCustomerType] = useState<"individual" | "company">(
        "individual"
    );
    const [newsletter, setNewsletter] = useState<"yes" | "no">("yes");

    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMsg(null);

        const eMail = email.trim();
        const p1 = password.trim();
        const p2 = passwordRepeat.trim();

        if (!eMail) {
            setMsg("Введите Email.");
            return;
        }
        if (!p1) {
            setMsg("Введите пароль.");
            return;
        }
        if (p1 !== p2) {
            setMsg("Пароли не совпадают.");
            return;
        }

        // ✅ ВАЖНО: переводим radio value в то, что ты хочешь хранить в БД
        const customer_type = customerType === "company" ? "ur" : "fiz";

        try {
            setLoading(true);

            await api.post("/users/create", {
                email: eMail,
                password_hash: p1,     // сырой пароль, бэк захеширует BCrypt
                customer_type,         // ✅ новое поле
                // is_admin: false,     // можно убрать, бэк всё равно ставит false
            });

            setMsg("Аккаунт создан ✅");

            setName("");
            setEmail("");
            setPhone("");
            setPassword("");
            setPasswordRepeat("");
            setCustomerType("individual");
            setNewsletter("yes");
        } catch (err: any) {
            console.error(err);
            const backendMsg =
                err?.response?.data?.message ||
                err?.response?.data ||
                "Не удалось создать аккаунт. Проверь backend.";
            setMsg(String(backendMsg));
        } finally {
            setLoading(false);
        }
    };


    return (
        <div
            className="min-vh-100 d-flex align-items-center py-5"
            style={{
                backgroundImage:
                    "radial-gradient(1000px 600px at 12% 8%, rgba(243, 201, 203, 0.55), transparent 60%)," +
                    "radial-gradient(900px 540px at 90% 12%, rgba(241, 173, 176, 0.18), transparent 62%)," +
                    "radial-gradient(1100px 700px at 35% 105%, rgba(111, 31, 42, 0.08), transparent 58%)," +
                    "linear-gradient(180deg, #f8efe7, #fbf4ee)",
                backgroundSize: "cover",
                backgroundPosition: "center",
                fontFamily: "'Playfair Display', 'Times New Roman', serif",
                color: "#2a1216",
            }}
        >
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-md-10 col-lg-8 col-xl-6">
                        <div
                            className="shadow-lg"
                            style={{
                                borderRadius: 22,
                                overflow: "hidden",
                                border: "1px solid rgba(111, 31, 42, 0.20)",
                                outline: "3px solid rgba(111, 31, 42, 0.10)",
                                outlineOffset: "-10px",
                                background:
                                    "radial-gradient(circle at 20% 12%, rgba(243,201,203,0.22), transparent 55%), rgba(255,255,255,0.60)",
                                boxShadow:
                                    "0 18px 55px rgba(20, 8, 12, 0.18), 0 0 0 2px rgba(111, 31, 42, 0.10)",
                            }}
                        >
                            <div
                                style={{
                                    padding: "26px 22px 18px",
                                    borderBottom: "1px solid rgba(111,31,42,0.14)",
                                    background:
                                        "linear-gradient(180deg, rgba(247,221,224,0.55), rgba(255,255,255,0.0))",
                                }}
                            >
                                <div
                                    className="d-flex align-items-center gap-3"
                                    style={{ justifyContent: "space-between", flexWrap: "wrap" }}
                                >
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            style={{
                                                width: 54,
                                                height: 54,
                                                borderRadius: 999,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                color: "#fbf4ee",
                                                fontWeight: 800,
                                                letterSpacing: "0.06em",
                                                background:
                                                    "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45), transparent 55%)," +
                                                    "linear-gradient(135deg, rgba(177, 74, 83, 0.92), rgba(111, 31, 42, 0.96))",
                                                boxShadow:
                                                    "0 10px 22px rgba(20, 8, 12, 0.18), 0 0 0 2px rgba(111, 31, 42, 0.14)",
                                            }}
                                        >
                                            RO
                                        </div>

                                        <div style={{ lineHeight: 1.05 }}>
                                            <div
                                                style={{
                                                    fontWeight: 800,
                                                    letterSpacing: "0.12em",
                                                    textTransform: "uppercase",
                                                    fontSize: "1.05rem",
                                                    color: "rgba(111, 31, 42, 0.92)",
                                                }}
                                            >
                                                ROLMARK
                                            </div>
                                            <div style={{ color: "rgba(42, 18, 22, 0.70)", fontWeight: 600 }}>
                                                Регистрация в салоне • XIX век
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 10,
                                            padding: "8px 12px",
                                            borderRadius: 999,
                                            border: "1px solid rgba(111, 31, 42, 0.22)",
                                            background: "rgba(255,255,255,0.62)",
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.82rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        <span>✦</span>
                                        <span>Новый аккаунт</span>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        marginTop: 14,
                                        height: 1,
                                        background:
                                            "linear-gradient(90deg, transparent, rgba(111, 31, 42, 0.26), transparent)",
                                        position: "relative",
                                    }}
                                >
                                    <span
                                        style={{
                                            position: "absolute",
                                            left: 0,
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "rgba(111, 31, 42, 0.55)",
                                        }}
                                    >
                                        ✦
                                    </span>
                                    <span
                                        style={{
                                            position: "absolute",
                                            right: 0,
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "rgba(111, 31, 42, 0.55)",
                                        }}
                                    >
                                        ✦
                                    </span>
                                </div>

                                <p
                                    className="mb-0 mt-3"
                                    style={{
                                        color: "rgba(42,18,22,0.72)",
                                        fontWeight: 600,
                                        lineHeight: 1.35,
                                    }}
                                >
                                    Заполните поля ниже — и доступ к покупкам, истории заказов и салонным предложениям
                                    будет открыт.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="p-4 p-md-5">
                                {/* Имя */}
                                <div className="row align-items-center g-3 mb-3">
                                    <label
                                        htmlFor="name"
                                        className="col-12 col-md-4 col-form-label"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Имя
                                    </label>
                                    <div className="col-12 col-md-8">
                                        <input
                                            id="name"
                                            type="text"
                                            className="form-control form-control-sm"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Ваше имя"
                                            style={{
                                                borderRadius: 16,
                                                border: "1px solid rgba(111,31,42,0.22)",
                                                background: "rgba(251,244,238,0.78)",
                                                color: "rgba(42,18,22,0.92)",
                                                boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="row align-items-center g-3 mb-3">
                                    <label
                                        htmlFor="email"
                                        className="col-12 col-md-4 col-form-label"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Email
                                    </label>
                                    <div className="col-12 col-md-8">
                                        <input
                                            id="email"
                                            type="email"
                                            className="form-control form-control-sm"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="mail@example.com"
                                            style={{
                                                borderRadius: 16,
                                                border: "1px solid rgba(111,31,42,0.22)",
                                                background: "rgba(251,244,238,0.78)",
                                                color: "rgba(42,18,22,0.92)",
                                                boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Телефон */}
                                <div className="row align-items-center g-3 mb-3">
                                    <label
                                        htmlFor="phone"
                                        className="col-12 col-md-4 col-form-label"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Телефон
                                    </label>
                                    <div className="col-12 col-md-8">
                                        <input
                                            id="phone"
                                            type="tel"
                                            className="form-control form-control-sm"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="+375 (__) ___ __ __"
                                            style={{
                                                borderRadius: 16,
                                                border: "1px solid rgba(111,31,42,0.22)",
                                                background: "rgba(251,244,238,0.78)",
                                                color: "rgba(42,18,22,0.92)",
                                                boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Пароль */}
                                <div className="row align-items-center g-3 mb-3">
                                    <label
                                        htmlFor="password"
                                        className="col-12 col-md-4 col-form-label"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Пароль
                                    </label>
                                    <div className="col-12 col-md-8">
                                        <input
                                            id="password"
                                            type="password"
                                            className="form-control form-control-sm"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="********"
                                            style={{
                                                borderRadius: 16,
                                                border: "1px solid rgba(111,31,42,0.22)",
                                                background: "rgba(251,244,238,0.78)",
                                                color: "rgba(42,18,22,0.92)",
                                                boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Повторить пароль */}
                                <div className="row align-items-center g-3 mb-3">
                                    <label
                                        htmlFor="passwordRepeat"
                                        className="col-12 col-md-4 col-form-label"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Повторить пароль
                                    </label>
                                    <div className="col-12 col-md-8">
                                        <input
                                            id="passwordRepeat"
                                            type="password"
                                            className="form-control form-control-sm"
                                            value={passwordRepeat}
                                            onChange={(e) => setPasswordRepeat(e.target.value)}
                                            placeholder="********"
                                            style={{
                                                borderRadius: 16,
                                                border: "1px solid rgba(111,31,42,0.22)",
                                                background: "rgba(251,244,238,0.78)",
                                                color: "rgba(42,18,22,0.92)",
                                                boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Покупатель */}
                                <div className="row g-3 mb-3">
                                    <div
                                        className="col-12 col-md-4"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Покупатель
                                    </div>
                                    <div className="col-12 col-md-8">
                                        <div className="vbs-radio">
                                            <div className="form-check mb-2">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="customerType"
                                                    value="individual"
                                                    checked={customerType === "individual"}
                                                    onChange={() => setCustomerType("individual")}
                                                    id="customerType1"
                                                />
                                                <label className="form-check-label" htmlFor="customerType1">
                                                    Физлицо
                                                </label>
                                            </div>

                                            <div className="form-check">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="customerType"
                                                    value="company"
                                                    checked={customerType === "company"}
                                                    onChange={() => setCustomerType("company")}
                                                    id="customerType2"
                                                />
                                                <label className="form-check-label" htmlFor="customerType2">
                                                    Юрлицо
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Рассылка */}
                                <div className="row g-3 mb-4">
                                    <div
                                        className="col-12 col-md-4"
                                        style={{
                                            fontWeight: 800,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            fontSize: "0.85rem",
                                            color: "rgba(111, 31, 42, 0.92)",
                                        }}
                                    >
                                        Рассылка
                                    </div>
                                    <div className="col-12 col-md-8">
                                        <div className="vbs-radio">
                                            <div className="form-check mb-2">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="newsletter"
                                                    value="yes"
                                                    checked={newsletter === "yes"}
                                                    onChange={() => setNewsletter("yes")}
                                                    id="news1"
                                                />
                                                <label className="form-check-label" htmlFor="news1">
                                                    Да
                                                </label>
                                            </div>

                                            <div className="form-check">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="newsletter"
                                                    value="no"
                                                    checked={newsletter === "no"}
                                                    onChange={() => setNewsletter("no")}
                                                    id="news2"
                                                />
                                                <label className="form-check-label" htmlFor="news2">
                                                    Нет
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Сообщение */}
                                {msg && (
                                    <div
                                        className="alert py-2 mb-3"
                                        role="alert"
                                        style={{
                                            borderRadius: 16,
                                            border: "1px solid rgba(111,31,42,0.22)",
                                            background: "rgba(251,244,238,0.80)",
                                            color: "rgba(42,18,22,0.84)",
                                            fontWeight: 700,
                                        }}
                                    >
                                        {msg}
                                    </div>
                                )}

                                {/* Кнопка */}
                                <div className="d-flex justify-content-start">
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="btn btn-sm px-4 py-2"
                                        style={{
                                            borderRadius: 16,
                                            fontWeight: 900,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            border: "1px solid rgba(255,255,255,0.22)",
                                            color: "#fbf4ee",
                                            background:
                                                "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.35), transparent 55%)," +
                                                "linear-gradient(135deg, rgba(177, 74, 83, 0.95), rgba(111, 31, 42, 0.98))",
                                            boxShadow:
                                                "0 18px 36px rgba(20, 8, 12, 0.16), 0 0 0 2px rgba(111, 31, 42, 0.12)",
                                            opacity: loading ? 0.7 : 1,
                                        }}
                                    >
                                        {loading ? "Создаю..." : "Создать аккаунт"}
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* мини-примечание снизу */}
                        <div
                            className="text-center mt-3"
                            style={{
                                color: "rgba(42,18,22,0.62)",
                                fontFamily: "'Cormorant Garamond', 'Times New Roman', serif",
                                fontWeight: 700,
                            }}
                        >
                            Нажимая «Создать аккаунт», вы соглашаетесь с правилами салона и обработкой данных.
                        </div>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Cormorant+Garamond:wght@400;600;700&display=swap");

                .vbs-radio .form-check-input {
                    border-color: rgba(111, 31, 42, 0.30);
                }

                .vbs-radio .form-check-input:checked {
                    background-color: rgba(177, 74, 83, 0.95);
                    border-color: rgba(177, 74, 83, 0.95);
                }

                .vbs-radio .form-check-label {
                    font-weight: 800;
                    color: rgba(42, 18, 22, 0.82);
                }
            `}</style>
        </div>
    );
};

export default RegisterForm;
