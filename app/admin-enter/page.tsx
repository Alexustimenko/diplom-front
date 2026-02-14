
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminEnterPage() {
    const router = useRouter();
    const [login, setLogin] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (login === "rolmark-admin" && password === "rolmark-password") {
            setError(null);
            router.push("/admin");
        } else {
            setError("Неверный логин или пароль. Доступ только для администрации ROLMARK.");
        }
    };

    return (
        <div
            className="min-vh-100 d-flex align-items-center justify-content-center"
            style={{
                backgroundImage:
                    "linear-gradient(rgba(20, 10, 0, 0.8), rgba(10, 5, 0, 0.9)), url('https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1600')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                fontFamily: "'Playfair Display', 'Times New Roman', serif",
                color: "#f7e4c9",
            }}
        >
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-md-10 col-lg-8">
                        <div
                            className="shadow-lg"
                            style={{
                                background:
                                    "radial-gradient(circle at top, rgba(255,255,255,0.07), transparent 60%), rgba(30,15,5,0.95)",
                                border: "1px solid rgba(180,130,70,0.8)",
                                boxShadow:
                                    "0 0 40px rgba(0,0,0,0.8), 0 0 0 4px rgba(80,40,15,0.6)",
                                borderRadius: "18px",
                                overflow: "hidden",
                            }}
                        >
                            <div className="row g-0">
                                {/* Левая часть: описание магазина */}
                                <div
                                    className="col-md-6 d-none d-md-flex flex-column justify-content-between"
                                    style={{
                                        borderRight: "1px solid rgba(120,80,40,0.5)",
                                        background:
                                            "linear-gradient(135deg, rgba(60,30,10,0.8), rgba(25,10,5,0.95))",
                                    }}
                                >
                                    <div className="p-4 pb-4">
                                        <h1
                                            className="h3 text-uppercase mb-2"
                                            style={{
                                                letterSpacing: "0.15em",
                                                color: "#f2d2a0",
                                            }}
                                        >
                                            Магазин мебели
                                        </h1>
                                        <h2
                                            className="h5 mb-3"
                                            style={{
                                                color: "#ffe7c0",
                                                textShadow: "0 0 8px rgba(0,0,0,0.6)",
                                            }}
                                        >
                                            ROLMARK • Основан в XIX веке
                                        </h2>
                                        <p
                                            className="small mb-3"
                                            style={{ color: "#e2c59d", lineHeight: 1.5 }}
                                        >
                                            В уютных залах магазина ROLMARK представлены кресла,
                                            диваны, столы и стулья, выполненные в духе лучших традиций
                                            мебельных мастерских XIX века. Каждый предмет тщательно
                                            отобран и подготовлен к продаже.
                                        </p>
                                        <p
                                            className="small mb-0"
                                            style={{ color: "#d9b58b", lineHeight: 1.5 }}
                                        >
                                            Административная часть магазина скрыта от глаз посетителей
                                            и предназначена только для управляющих, кладовщиков и
                                            старших мастеров. Здесь ведётся учёт заказов, поставок и
                                            новых коллекций.
                                        </p>
                                    </div>
                                </div>




                                {/* Правая часть: форма входа */}
                                <div className="col-md-6">
                                    <div className="p-4 p-md-5">
                                        <div className="text-center mb-4">
                                            <div
                                                className="d-inline-flex align-items-center justify-content-center mb-3"
                                                style={{
                                                    width: 70,
                                                    height: 70,
                                                    borderRadius: "50%",
                                                    border: "2px solid #d2a569",
                                                    boxShadow: "0 0 18px rgba(0,0,0,0.8)",
                                                    background:
                                                        "radial-gradient(circle at 30% 20%, #ffe0a8, #8b5a2b)",
                                                    color: "#3b1d07",
                                                    fontWeight: 700,
                                                    fontSize: "1.4rem",
                                                }}
                                            >
                                                RO
                                            </div>
                                            <h2
                                                className="h4 mb-2"
                                                style={{
                                                    letterSpacing: "0.09em",
                                                    textTransform: "uppercase",
                                                    color: "#f4d7aa",
                                                }}
                                            >
                                                Войти в административную часть магазина
                                            </h2>
                                            <p className="small mb-0" style={{ color: "#d8b48a" }}>
                                                Доступ только для администрации и ответственных лиц
                                                магазина ROLMARK.
                                            </p>
                                        </div>

                                        <form onSubmit={handleSubmit}>
                                            <div className="mb-3">
                                                <label
                                                    htmlFor="adminLogin"
                                                    className="form-label small text-uppercase"
                                                    style={{ letterSpacing: "0.08em", color: "#eac79b" }}
                                                >
                                                    Логин
                                                </label>
                                                <input
                                                    type="text"
                                                    id="adminLogin"
                                                    className="form-control form-control-sm"
                                                    style={{
                                                        backgroundColor: "rgba(15,7,3,0.95)",
                                                        borderColor: "#9b6c3b",
                                                        color: "#f8e3c1",
                                                    }}
                                                    placeholder="rolmark-admin"
                                                    value={login}
                                                    onChange={(e) => setLogin(e.target.value)}
                                                />
                                            </div>

                                            <div className="mb-3">
                                                <label
                                                    htmlFor="adminPassword"
                                                    className="form-label small text-uppercase"
                                                    style={{ letterSpacing: "0.08em", color: "#eac79b" }}
                                                >
                                                    Пароль
                                                </label>
                                                <input
                                                    type="password"
                                                    id="adminPassword"
                                                    className="form-control form-control-sm"
                                                    style={{
                                                        backgroundColor: "rgba(15,7,3,0.95)",
                                                        borderColor: "#9b6c3b",
                                                        color: "#f8e3c1",
                                                    }}
                                                    placeholder="rolmark-password"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                />
                                            </div>

                                            {error && (
                                                <div
                                                    className="mb-3 small"
                                                    style={{ color: "#ffb3a3" }}
                                                >
                                                    {error}
                                                </div>
                                            )}




                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <div className="form-check">
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        id="rememberMe"
                                                        style={{
                                                            backgroundColor: "rgba(15,7,3,0.95)",
                                                            borderColor: "#b07a42",
                                                        }}
                                                    />
                                                    <label
                                                        className="form-check-label small"
                                                        htmlFor="rememberMe"
                                                        style={{ color: "#d9b58b" }}
                                                    >
                                                        Запомнить меня
                                                    </label>
                                                </div>
                                                <span
                                                    className="small"
                                                    style={{ color: "#b88c5c", cursor: "pointer" }}
                                                >
                          Забыли пароль?
                        </span>
                                            </div>

                                            <button
                                                type="submit"
                                                className="btn btn-sm w-100"
                                                style={{
                                                    background:
                                                        "linear-gradient(135deg, #d69b4a, #8b5323)",
                                                    borderColor: "#b17635",
                                                    color: "#2b1204",
                                                    fontWeight: 700,
                                                    letterSpacing: "0.08em",
                                                    textTransform: "uppercase",
                                                    boxShadow:
                                                        "0 0 18px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,220,170,0.4)",
                                                }}
                                            >
                                                Войти в административную часть магазина
                                            </button>
                                        </form>

                                        <div className="mt-4 pt-3 border-top border-secondary">
                                            <p
                                                className="small mb-1 text-center"
                                                style={{ color: "#caa172" }}
                                            >
                                                Любое несанкционированное проникновение в
                                                административный раздел магазина может привести к
                                                отмене заказов и разбору с руководством.
                                            </p>
                                            <p
                                                className="small mb-0 text-center"
                                                style={{ color: "#a77b4b" }}
                                            >
                                                Вернуться в{" "}
                                                <a
                                                    href="/"
                                                    style={{
                                                        color: "#f5d39c",
                                                        textDecoration: "underline",
                                                    }}
                                                >
                                                    зал мебели для клиентов
                                                </a>
                                                .
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                {/* /Правая часть */}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}