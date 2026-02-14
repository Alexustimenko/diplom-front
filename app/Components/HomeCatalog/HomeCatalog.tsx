"use client";

import { useMemo, useState,useEffect } from "react";
import Link from "next/link";
import {initialItems} from "@/app/Components/Cart/Cart";
import {flyChairToCart} from "@/app/utils/flyChairToCart";
import {getAllProducts} from "@/app/services/products";

type Category = "chair" | "table" | "accessory";

type Product = {
    id: number;
    name: string;
    price: number;
    category: Category;
};

const PRODUCTS: Product[] = Array.from({ length: 30 }).map((_, i) => {
    const categories: Category[] = ["chair", "table", "accessory"];
    const category = categories[i % categories.length];
    return {
        id: i + 1,
        name:
            category === "chair"
                ? `Кресло №${i + 1}`
                : category === "table"
                    ? `Стол №${i + 1}`
                    : `Аксессуар №${i + 1}`,
        price: 100 + (i % 10) * 35,
        category,
    };
});

const ITEMS_PER_PAGE = 6;

const HomeCatalog: React.FC = () => {
    const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
    const [maxPrice, setMaxPrice] = useState<number | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [productsData, setProductsData] = useState<any[]>([]);
    useEffect(()=>{
          getAllProducts().then(res=>res.data).then(data=>setProductsData(data));
    },[])
    useEffect(()=>{
        console.log(productsData);
    },[productsData])
    const toggleCategory = (cat: Category) => {
        setCurrentPage(1);
        setSelectedCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        );
    };

    const handlePriceChange = (value: string) => {
        setCurrentPage(1);
        setMaxPrice(value ? Number(value) : null);
    };

    const filteredProducts = useMemo(() => {
        return PRODUCTS.filter((p) => {
            if (selectedCategories.length && !selectedCategories.includes(p.category))
                return false;
            if (maxPrice !== null && p.price > maxPrice) return false;
            return true;
        });
    }, [selectedCategories, maxPrice]);

    const pageCount = Math.max(
        1,
        Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
    );

    const currentItems = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredProducts, currentPage]);

    const handlePageClick = (page: number) => {
        if (page < 1 || page > pageCount) return;
        setCurrentPage(page);
    };

    const handleAddToCart = (product: Product) => {
        initialItems.push(product)

    };

    return (
        <div className="w-full bg-gray-100">
            {/* Карусель с баннерами */}
            <div className="mx-auto max-w-6xl px-4">
                <div className="bg-rose-400 py-10 text-center text-white">
                    Карусель с баннерами
                </div>
            </div>

            <div className="mx-auto flex max-w-6xl gap-6 px-4 py-8">
                {/* Блок фильтров */}
                <aside className="w-64 bg-gray-200 p-4 text-sm text-gray-900">
                    <h2 className="mb-4 font-semibold">Фильтры</h2>

                    {/* Категории */}
                    <div className="mb-6">
                        <p className="mb-2 text-xs font-semibold uppercase text-gray-700">
                            Категория
                        </p>
                        <div className="space-y-1">
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes("chair")}
                                    onChange={() => toggleCategory("chair")}
                                />
                                <span>Кресла</span>
                            </label>
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes("table")}
                                    onChange={() => toggleCategory("table")}
                                />
                                <span>Столы</span>
                            </label>
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes("accessory")}
                                    onChange={() => toggleCategory("accessory")}
                                />
                                <span>Аксессуары</span>
                            </label>
                        </div>
                    </div>


                    {/* Цена */}
                    <div className="mb-6">
                        <p className="mb-2 text-xs font-semibold uppercase text-gray-700">
                            Цена до, р.
                        </p>
                        <input
                            type="number"
                            min={0}
                            value={maxPrice ?? ""}
                            onChange={(e) => handlePriceChange(e.target.value)}
                            className="h-9 w-full bg-gray-100 px-2 text-sm outline-none"
                            placeholder="Без лимита"
                        />
                    </div>

                    {/* Cортировка (для красоты) */}
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase text-gray-700">
                            Сортировка
                        </p>
                        <select className="h-9 w-full bg-gray-100 px-2 text-sm outline-none">
                            <option>По популярности</option>
                            <option>Сначала дешевле</option>
                            <option>Сначала дороже</option>
                        </select>
                    </div>
                </aside>

                {/* Сетка товаров */}
                <section className="flex-1 bg-gray-200 p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {productsData?.map((product) => (
                            <Link
                                key={product.id}
                                href={`/product/${product.id}`}
                                className="flex flex-col bg-gray-300 p-4 hover:bg-gray-400 transition"
                            >
                                <div className="mb-3 h-32 bg-gray-400" />
                                <h3 className="mb-1 text-sm font-semibold text-gray-900">
                                    {product?.description}
                                </h3>
                                <p className="mb-3 text-sm text-gray-800">{product.price} р.</p>
                                <button
                                    onClick={(e) => {
                                        e.preventDefault(); // чтобы не переходить при добавлении
                                        handleAddToCart(product);
                                        flyChairToCart(e.currentTarget);
                                    }}
                                    className="mt-auto h-9 bg-red-500 text-sm font-semibold text-white hover:bg-red-600"
                                >
                                    В корзину
                                </button>
                            </Link>
                        ))}

                        {currentItems.length === 0 && (
                            <div className="col-span-full py-10 text-center text-sm text-gray-700">
                                По выбранным фильтрам товаров нет
                            </div>
                        )}
                    </div>

                    {/* Пагинация */}
                    <div className="mt-6 flex justify-center text-sm text-gray-900">
                        <button
                            className="mx-1 px-1"
                            onClick={() => handlePageClick(currentPage - 1)}
                        >
                            {"<<"}
                        </button>
                        {Array.from({ length: pageCount }).map((_, i) => {
                            const page = i + 1;
                            return (
                                <button
                                    key={page}
                                    onClick={() => handlePageClick(page)}
                                    className={`mx-1 px-1 ${
                                        page === currentPage ? "font-semibold underline" : ""
                                    }`}
                                >
                                    {page}
                                </button>
                            );
                        })}
                        <button
                            className="mx-1 px-1"
                            onClick={() => handlePageClick(currentPage + 1)}
                        >
                            {">>"}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default HomeCatalog;