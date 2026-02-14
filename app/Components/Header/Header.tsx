"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const Header: React.FC = () => {
    const cartRef = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
    useEffect(() => {
        if (typeof window != "undefined"){
            (window as any).__getCartRect = () =>
                cartRef.current?.getBoundingClientRect();
        }
    },[])
    const [isContactsOpen, setIsContactsOpen] = useState(false);
    const [isCatalogOpen, setIsCatalogOpen] = useState(false);

    return (
        <header className="w-full bg-gray-100">
            <div className="mx-auto max-w-6xl px-6 py-4">
                {/* Верхняя строка */}
                <div className="flex items-center justify-between gap-4">
                    {/* Логотип */}
                    <div className="flex items-center">
                        <Link
                            href="/"
                            className="flex h-16 w-36 items-center justify-center bg-red-500 text-sm font-semibold text-white"
                        >
                            ЛОГО
                        </Link>
                    </div>

                    {/* Блок контактов */}
                    <div className="relative flex-1 flex justify-center">
                        <button
                            type="button"
                            onClick={() => setIsContactsOpen((prev) => !prev)}
                            className="flex h-12 w-full max-w-md items-center justify-center bg-red-500 text-sm font-semibold text-white shadow-sm transition hover:bg-red-600"
                        >
                            Блок контактов (телефон)
                            <span className="ml-2">▾</span>
                        </button>

                        {isContactsOpen && (
                            <div className="absolute top-full z-20 mt-2 w-full max-w-md rounded-md bg-white p-4 text-sm shadow-lg">
                                <p className="font-semibold text-gray-900">Наши контакты</p>
                                <p className="mt-1 text-gray-700">+375 (29) 351 45 50</p>
                                <p className="mt-1 text-gray-700">+375 (17) 348 99 82</p>
                                <p className="mt-1 text-gray-700">+375 (29) 751 45 50</p>
                                <p className="mt-1 text-gray-700">Ежедневно с 9:00 до 21:00</p>

                            </div>
                        )}
                    </div>

                    {/* Аккаунт / корзина */}
                    <div className="flex items-center gap-3">
                        <Link
                        href="/login"
                        className="flex h-12 w-24 items-center justify-center bg-red-500 text-sm font-semibold text-white hover:bg-red-600">
                            Войти
                        </Link>
                        <Link
                        href="/cart"
                        ref={cartRef}
                        className="flex h-12 w-24 items-center justify-center bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                        >
                            Корзина
                        </Link>
                    </div>
                </div>

                {/* Линия */}
                <div className="mt-4 h-px w-full bg-gray-300" />

                {/* Нижняя строка */}
                <div className="mt-4 flex items-center justify-between gap-4">
                    {/* Меню слева */}
                    <div className="flex items-center gap-3">
                        {/* Каталог товаров */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setIsCatalogOpen((prev) => !prev)}
                                className="flex h-12 items-center justify-center bg-red-500 px-6 text-sm font-semibold text-white hover:bg-red-600"
                            >
                                Каталог товаров
                                <span className="ml-2">▾</span>
                            </button>
                            {isCatalogOpen && (
                                <div className="absolute left-0 top-full z-20 mt-2 w-64 rounded-md bg-white p-4 text-sm shadow-lg">
                                    <ul className="space-y-2">
                                        <li>
                                            <button className="w-full text-left text-gray-800 hover:text-red-500">
                                                Кресла
                                            </button>
                                        </li>
                                        <li>
                                            <button className="w-full text-left text-gray-800 hover:text-red-500">
                                                Столы
                                            </button>
                                        </li>
                                        <li>
                                            <button className="w-full text-left text-gray-800 hover:text-red-500">
                                                Аксессуары
                                            </button>
                                        </li>
                                        <li>
                                            <button className="w-full text-left text-gray-800 hover:text-red-500">
                                                Все товары
                                            </button>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </div>

                        <Link
                        href="/chair-installment"
                        className="flex h-12 items-center justify-center bg-red-500 px-6 text-sm font-semibold text-white hover:bg-red-600">
                            Кресло в рассрочку
                        </Link>
                        <Link href="/sales"
                              className="flex h-12 items-center justify-center bg-red-500 px-6 text-sm font-semibold text-white hover:bg-red-600">
                            Акции
                        </Link>
                        <Link
                        href="/about"
                        className="flex h-12 items-center justify-center bg-red-500 px-6 text-sm font-semibold text-white hover:bg-red-600">
                            О нас
                        </Link>
                    </div>

                    {/* Поиск справа */}
                    <form className="flex w-full max-w-xs items-center">
                        <input
                            type="text"
                            placeholder="Поиск"
                            className="h-12 w-full border border-gray-300 bg-white px-3 text-sm outline-none focus:border-red-500"
                        />
                    </form>
                </div>
            </div>
        </header>
    );
};

export default Header;