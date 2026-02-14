"use client";

import React from "react";
import Link from "next/link";

const LoginForm: React.FC = () => {
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

    };

    return (
        <div className="w-full bg-white py-16">
            <form
                onSubmit={handleSubmit}
                className="mx-auto flex max-w-xl flex-col gap-10"
            >
                {/* Email */}
                <div className="flex items-center gap-6">
                    <label className="w-24 text-sm text-gray-800" htmlFor="email">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        className="h-9 w-full bg-gray-200 px-3 text-sm outline-none"
                    />
                </div>

                {/* Пароль + ссылка забыли пароль */}
                <div className="space-y-2">
                    <div className="flex items-center gap-6">
                        <label className="w-24 text-sm text-gray-800" htmlFor="password">
                            Пароль
                        </label>
                        <input
                            id="password"
                            type="password"
                            className="h-9 w-full bg-gray-200 px-3 text-sm outline-none"
                        />
                    </div>
                    <div className="flex justify-between pr-0 sm:pr-0">
                        <button
                            type="button"
                            className="text-xs text-gray-700 underline underline-offset-2"
                        >
                            Забыли пароль?
                        </button>
                        <Link
                        href="/register"
                        className="text-xs text-gray-700 underline underline-offset-2">
                            Нет аккаутна? Зарегистрироваться
                        </Link>
                    </div>
                </div>

                {/* Кнопки */}
                <div className="mt-6 flex justify-between">
                    <button
                        type="button"
                        className="h-11 w-40 bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                    >
                        Отмена
                    </button>
                    <button
                        type="submit"
                        className="h-11 w-40 bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                    >
                        Войти
                    </button>
                </div>
            </form>
        </div>
    );
};

export default LoginForm;