"use client";

import React from "react";
import Link from "next/link";

const LoginForm: React.FC = () => {
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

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
                                                Вход в салон • XIX век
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
                                        <span>Личный кабинет</span>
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
                                    Введите данные — и ваш салонный кабинет откроет историю заказов, покупки и
                                    избранное.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="p-4 p-md-5">
                                {/* Email */}
                                <div className="row align-items-center g-3 mb-4">
                                    <label
                                        className="col-12 col-md-4 col-form-label"
                                        htmlFor="email"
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

                                {/* Пароль */}
                                <div className="row align-items-center g-3 mb-2">
                                    <label
                                        className="col-12 col-md-4 col-form-label"
                                        htmlFor="password"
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

                                {/* Ссылки */}
                                <div className="d-flex justify-content-between flex-wrap gap-2 mt-2">
                                    <button
                                        type="button"
                                        className="btn p-0"
                                        style={{
                                            fontSize: "0.82rem",
                                            fontWeight: 800,
                                            color: "rgba(42,18,22,0.72)",
                                            textDecoration: "underline",
                                            textUnderlineOffset: 3,
                                        }}
                                    >
                                        Забыли пароль?
                                    </button>

                                    <Link
                                        href="/register"
                                        className="btn p-0"
                                        style={{
                                            fontSize: "0.82rem",
                                            fontWeight: 800,
                                            color: "rgba(42,18,22,0.72)",
                                            textDecoration: "underline",
                                            textUnderlineOffset: 3,
                                        }}
                                    >
                                        Нет аккаунта? Зарегистрироваться
                                    </Link>
                                </div>

                                {/* Кнопки */}
                                <div className="d-flex justify-content-between gap-2 mt-4">
                                    <button
                                        type="button"
                                        className="btn btn-sm px-4 py-2"
                                        style={{
                                            borderRadius: 16,
                                            fontWeight: 900,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            border: "1px solid rgba(111,31,42,0.22)",
                                            color: "rgba(42,18,22,0.92)",
                                            background: "rgba(255,255,255,0.62)",
                                            boxShadow: "0 12px 26px rgba(20, 8, 12, 0.08)",
                                        }}
                                    >
                                        Отмена
                                    </button>

                                    <button
                                        type="submit"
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
                                        }}
                                    >
                                        Войти
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div
                            className="text-center mt-3"
                            style={{
                                color: "rgba(42,18,22,0.62)",
                                fontFamily: "'Cormorant Garamond', 'Times New Roman', serif",
                                fontWeight: 700,
                            }}
                        >
                            Добро пожаловать обратно в салон ROLMARK.
                        </div>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Cormorant+Garamond:wght@400;600;700&display=swap");
            `}</style>
        </div>
    );
};

export default LoginForm;
