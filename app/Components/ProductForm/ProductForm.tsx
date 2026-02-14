"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { initialItems } from "@/app/Components/Cart/Cart";

const COLORS = [
    { name: "Черный", hex: "#333333" },
    { name: "Серый", hex: "#999999" },
    { name: "Бежевый", hex: "#d4c4aa" },
];

type Category = "chair" | "table" | "accessory";

type Product = {
    id: number;
    name: string;
    price: number;
    category: Category;
};

const ProductForm: React.FC = () => {
    const [comments, setComments] = useState(["Cool", "Good", "Perfect"]);
    const [commentValue, setCommentValue] = useState("");
    const [color, setColor] = useState(COLORS[0]);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);

    // 👇 1) берем id из URL: /product/6 → id = 6
    const params = useParams();
    const id = Number(params?.id);

    // 👇 2) придумываем название и цену по id (по аналогии с каталогом)
    const productName = useMemo(() => {
        if (!id || Number.isNaN(id)) return "Товар";
        // чтобы было похоже на твои "Кресло №1" и т.п.
        return `Кресло №${id}`;
    }, [id]);

    const productPrice = useMemo(() => {
        if (!id || Number.isNaN(id)) return 100;
        return 100 + ((id - 1) % 10) * 35; // просто формула как в каталоге
    }, [id]);

    const handleColorChange = (newColor: { name: string; hex: string }) => {
        setColor(newColor);
    };

    const handleAddToCart = (product: Product) => {
        initialItems.push(product);
    };

    const handleAddComment = (comment: string) => {
        setComments([...comments, comment]);
    };

    return (
        <div className="w-full bg-gray-100 py-8">
            <div className="mx-auto max-w-5xl space-y-6">
                {/* Верхняя часть: фото + характеристики */}
                <section className="grid gap-4 bg-gray-200 p-4 md:grid-cols-[2fr,1fr]">
                    {/* Фото */}
                    <div
                        className="flex h-64 items-center justify-center bg-gray-400 transition-all"
                        style={{ backgroundColor: color.hex }}
                    >
                        <span className="text-white text-sm">Фотография</span>
                    </div>

                    {/* Характеристики */}
                    <div className="flex flex-col justify-between">
                        <div>
                            {/* 👇 ВОТ ТУТ выводим название товара */}
                            <h2 className="mb-2 text-lg font-semibold text-gray-900">
                                {productName}
                            </h2>

                            <h3 className="mb-2 text-sm font-semibold text-gray-900">
                                Характеристики:
                            </h3>
                            <ul className="list-disc pl-4 text-xs text-gray-800 space-y-1">
                                <li>Материал: экокожа</li>
                                <li>Производитель: МирКресел</li>
                                <li>Гарантия: 2 года</li>
                            </ul>
                        </div>

                        {/* Выбор цвета */}
                        <div className="mt-4">
                            <p className="text-sm font-semibold text-gray-900 mb-2">
                                Выбор цвета:
                            </p>
                            <div className="flex gap-2">
                                {COLORS.map((c) => (
                                    <button
                                        key={c.name}
                                        onClick={() => handleColorChange(c)}
                                        className={`h-6 w-6 border-2 ${
                                            c.hex === color.hex ? "border-red-500" : "border-gray-300"
                                        }`}
                                        style={{ backgroundColor: c.hex }}
                                        title={c.name}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Цена и кнопки */}
                        <div className="mt-6">
                            <p className="text-xl font-semibold text-gray-900 mb-3">
                                {productPrice} р
                            </p>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleAddToCart({
                                            id: id || 0,
                                            name: productName,
                                            price: productPrice,
                                            category: "chair", // можно тут не заморачиваться
                                        });
                                    }}
                                    className="mt-auto h-9 bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                                >
                                    В корзину
                                </button>

                                <button className="h-9 bg-red-500 text-sm font-semibold text-white hover:bg-red-600">
                                    Купить сейчас
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Описание товара */}
                <section className="bg-white p-6 text-sm text-gray-800">
                    <h3 className="mb-2 font-semibold text-gray-900">Описание товара:</h3>
                    <p>
                        Lorem Ipsum is simply dummy text of the printing and typesetting
                        industry. Lorem Ipsum has been the standard dummy text ever since
                        the 1500s...
                    </p>
                </section>

                {/* Комментарии */}
                <section className="grid gap-6 bg-gray-200 p-6 md:grid-cols-2">
                    {/* Комментарии покупателей */}
                    <div>
                        <h4 className="mb-3 text-sm font-semibold text-gray-900">
                            Комментарии покупателей:
                        </h4>
                        <div className="space-y-3">
                            {comments.map((comment, idx) => (
                                <div key={idx} className="bg-white p-3 text-xs text-gray-800">
                                    {comment}
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 flex justify-center text-xs text-gray-800">
                            {"<<"} 1 2 3 4 5 6 7 8 9 {">>"}
                        </div>
                    </div>

                    {/* Оставить комментарий */}
                    <div>
                        <h4 className="mb-3 text-sm font-semibold text-gray-900">
                            Оставить комментарий:
                        </h4>
                        <textarea
                            className="h-32 w-full border border-gray-400 p-2 text-xs outline-none focus:border-red-500"
                            placeholder="Ваш комментарий..."
                            onChange={(e) => setCommentValue(e.target.value)}
                            value={commentValue}
                        />
                        <button
                            className="mt-3 h-9 bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                            onClick={(e) => {
                                e.preventDefault();
                                setInfoMessage(
                                    "Отправить комментарий можно только оформив заказ. Это будет реализовано позже."
                                );
                            }}
                        >
                            Отправить
                        </button>
                        {infoMessage && (
                            <p className="mt-2 text-xs text-red-600">{infoMessage}</p>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default ProductForm;