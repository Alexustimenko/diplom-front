"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api from "../lib/api";
import { addToCart } from "../lib/cart";

// ===================== TYPES =====================
type Category = {
    category_id: number;
    name: string;
    parent?: { category_id: number; name?: string } | null;
    subcategories?: Category[] | null;
};

type Product = {
    product_id: number;
    model: string;
    description?: string | null;
    price_current: number;
    new_price?: number | null;
    stock_quantity?: number | null;
    is_active?: boolean;
    category?: { category_id: number; name?: string } | null;
    brand?: { id_brand: number; name?: string } | null;
};

// ===================== HELPERS =====================
function toNum(v: any): number | null {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

function normalizeCategory(x: any): Category | null {
    const id = toNum(x?.category_id ?? x?.categoryId ?? x?.id);
    if (id == null) return null;

    const parentRaw = x?.parent ?? null;
    const parentId = parentRaw
        ? toNum(parentRaw?.category_id ?? parentRaw?.categoryId ?? parentRaw?.id)
        : null;

    const subsRaw = Array.isArray(x?.subcategories) ? x.subcategories : [];
    const subcategories = subsRaw.map(normalizeCategory).filter(Boolean) as Category[];

    return {
        category_id: id,
        name: String(x?.name ?? ""),
        parent: parentId != null ? { category_id: parentId, name: String(parentRaw?.name ?? "") } : null,
        subcategories,
    };
}

function flattenUniqueCategories(input: Category[]): Category[] {
    const map = new Map<number, Category>();

    const visit = (c: Category) => {
        if (!map.has(c.category_id)) {
            map.set(c.category_id, {
                category_id: c.category_id,
                name: c.name,
                parent: c.parent ?? null,
                subcategories: [],
            });
        } else {
            const exist = map.get(c.category_id)!;
            exist.name = c.name;
            exist.parent = c.parent ?? null;
        }
        (c.subcategories ?? []).forEach(visit);
    };

    input.forEach(visit);

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

function buildTreeOrder(flat: Category[]) {
    const byParent = new Map<number | null, Category[]>();

    for (const c of flat) {
        const p = c.parent?.category_id ?? null;
        const arr = byParent.get(p) ?? [];
        arr.push(c);
        byParent.set(p, arr);
    }

    for (const [k, arr] of byParent.entries()) {
        arr.sort((a, b) => a.name.localeCompare(b.name, "ru"));
        byParent.set(k, arr);
    }

    const res: Array<{ c: Category; level: number }> = [];
    const dfs = (parentId: number | null, level: number) => {
        const children = byParent.get(parentId) ?? [];
        for (const child of children) {
            res.push({ c: child, level });
            dfs(child.category_id, level + 1);
        }
    };

    dfs(null, 0);
    return res;
}

function normalizeProduct(x: any): Product | null {
    const id = toNum(x?.product_id ?? x?.productId ?? x?.id);
    if (id == null) return null;

    const model = String(x?.model ?? x?.name ?? "");
    const priceCurrent = toNum(x?.price_current ?? x?.priceCurrent ?? x?.price);
    if (priceCurrent == null) return null;

    const newPrice = toNum(x?.new_price ?? x?.newPrice ?? x?.old_price ?? x?.oldPrice);
    const qty = toNum(x?.stock_quantity ?? x?.stockQuantity ?? x?.qty);

    const active = x?.is_active ?? x?.isActive ?? x?.active;
    const is_active = active == null ? true : Boolean(active);

    const catRaw = x?.category ?? null;
    const categoryId =
        catRaw != null
            ? toNum(catRaw?.category_id ?? catRaw?.categoryId ?? catRaw?.id)
            : toNum(x?.category_id ?? x?.categoryId);

    const category =
        categoryId != null
            ? { category_id: categoryId, name: String(catRaw?.name ?? x?.category_name ?? "") }
            : null;

    return {
        product_id: id,
        model,
        description: x?.description ?? null,
        price_current: priceCurrent,
        new_price: newPrice ?? null,
        stock_quantity: qty ?? null,
        is_active,
        category,
    };
}

// ===================== PAGE =====================
export default function HomePage() {
    // ---------- PRODUCTS ----------
    const [products, setProducts] = useState<Product[]>([]);
    const [productsLoading, setProductsLoading] = useState(false);
    const [productsError, setProductsError] = useState<string | null>(null);

    // ---------- CATEGORIES ----------
    const [categories, setCategories] = useState<Category[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(false);
    const [categoriesError, setCategoriesError] = useState<string | null>(null);
    const [catSelected, setCatSelected] = useState<Record<number, boolean>>({});

    // ---------- FILTERS ----------
    const [search, setSearch] = useState("");
    const [priceMax, setPriceMax] = useState<number>(999999);
    const [sort, setSort] = useState<"pop" | "priceAsc" | "priceDesc" | "new">("pop");

    // ---------- PAGINATION ----------
    const [page, setPage] = useState(1);
    const perPage = 12;

    // ===================== LOAD CATEGORIES =====================
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setCategoriesLoading(true);
                setCategoriesError(null);

                const res = await api.get("/categories");
                const raw = res.data;

                const list: any[] = Array.isArray(raw)
                    ? raw
                    : Array.isArray(raw?.content)
                        ? raw.content
                        : Array.isArray(raw?.data)
                            ? raw.data
                            : Array.isArray(raw?.categories)
                                ? raw.categories
                                : [];

                const normalizedTree = list.map(normalizeCategory).filter(Boolean) as Category[];
                const flat = flattenUniqueCategories(normalizedTree);

                setCategories(flat);

                const selected: Record<number, boolean> = {};
                flat.forEach((c) => (selected[c.category_id] = true));
                setCatSelected(selected);
            } catch (e) {
                console.error(e);
                setCategoriesError("Не удалось загрузить категории (GET /categories).");
                setCategories([]);
                setCatSelected({});
            } finally {
                setCategoriesLoading(false);
            }
        };

        fetchCategories();
    }, []);

    // ===================== LOAD PRODUCTS =====================
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setProductsLoading(true);
                setProductsError(null);

                const res = await api.get("/products");
                const raw = res.data;

                const list: any[] = Array.isArray(raw)
                    ? raw
                    : Array.isArray(raw?.content)
                        ? raw.content
                        : Array.isArray(raw?.data)
                            ? raw.data
                            : Array.isArray(raw?.products)
                                ? raw.products
                                : [];

                const norm = list.map(normalizeProduct).filter(Boolean) as Product[];
                norm.sort((a, b) => a.model.localeCompare(b.model, "ru"));
                setProducts(norm);
            } catch (e) {
                console.error(e);
                setProductsError("Не удалось загрузить товары (GET /products).");
                setProducts([]);
            } finally {
                setProductsLoading(false);
            }
        };

        fetchProducts();
    }, []);

    const orderedCategories = useMemo(() => buildTreeOrder(categories), [categories]);

    // ===================== FILTERED PRODUCTS =====================
    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();

        let arr = products.filter((p) => {
            const catId = p.category?.category_id ?? (p as any)?.category_id ?? null;

            const okCat = catId == null ? true : Boolean(catSelected[catId]);
            const okPrice = p.price_current <= priceMax;

            const okSearch =
                !s ||
                (p.model ?? "").toLowerCase().includes(s) ||
                (p.description ?? "").toLowerCase().includes(s) ||
                (p.category?.name ?? "").toLowerCase().includes(s);

            return okCat && okPrice && okSearch;
        });

        if (sort === "priceAsc") arr = [...arr].sort((a, b) => a.price_current - b.price_current);
        if (sort === "priceDesc") arr = [...arr].sort((a, b) => b.price_current - a.price_current);
        if (sort === "new") arr = [...arr].sort((a, b) => (b.new_price ? 1 : 0) - (a.new_price ? 1 : 0));

        return arr;
    }, [products, search, catSelected, priceMax, sort]);

    const pages = Math.max(1, Math.ceil(filtered.length / perPage));
    const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

    useEffect(() => {
        if (page > pages) setPage(pages);
    }, [page, pages]);

    // ===================== RENDER =====================
    return (
        <div className="home19-page py-5">
            <div className="container home19-container">
                <header className="home19-header">
                    <Link href="/" className="home19-brand">
                        ROLMARK
                    </Link>

                    <div className="home19-header-right">
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Поиск..."
                            className="home19-input"
                        />

                        <select
                            value={sort}
                            onChange={(e) => {
                                setSort(e.target.value as any);
                                setPage(1);
                            }}
                            className="home19-select"
                        >
                            <option value="pop">По популярности</option>
                            <option value="new">Сначала новинки</option>
                            <option value="priceAsc">Цена: по возрастанию</option>
                            <option value="priceDesc">Цена: по убыванию</option>
                        </select>

                        <Link href="/cart" className="home19-cartlink">
                            Корзина
                        </Link>
                    </div>
                </header>

                <div className="home19-divider" />

                <div className="home19-layout">
                    {/* ===== LEFT: FILTERS ===== */}
                    <aside className="home19-card">
                        <div className="home19-cardhead">Фильтры</div>
                        <div className="home19-cardbody">
                            <div style={{ marginBottom: 14 }}>
                                <div className="home19-label">Категории</div>

                                {categoriesLoading && <div>Загружаем категории...</div>}
                                {categoriesError && <div className="home19-error">{categoriesError}</div>}

                                {!categoriesLoading && !categoriesError && orderedCategories.length === 0 && (
                                    <div>Категорий пока нет.</div>
                                )}

                                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                                    {orderedCategories.map(({ c, level }) => (
                                        <label key={c.category_id} style={{ paddingLeft: 6 + level * 14 }}>
                                            <input
                                                type="checkbox"
                                                checked={Boolean(catSelected[c.category_id])}
                                                onChange={(e) => {
                                                    setCatSelected((prev) => ({ ...prev, [c.category_id]: e.target.checked }));
                                                    setPage(1);
                                                }}
                                                style={{ marginRight: 8 }}
                                            />
                                            {level > 0 ? "↳ " : ""}
                                            {c.name}
                                        </label>
                                    ))}
                                </div>

                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                                    <button
                                        type="button"
                                        className="home19-btn home19-btn-ghost"
                                        onClick={() => {
                                            const selected: Record<number, boolean> = {};
                                            categories.forEach((c) => (selected[c.category_id] = true));
                                            setCatSelected(selected);
                                            setPage(1);
                                        }}
                                    >
                                        Выбрать все
                                    </button>

                                    <button
                                        type="button"
                                        className="home19-btn home19-btn-ghost"
                                        onClick={() => {
                                            const selected: Record<number, boolean> = {};
                                            categories.forEach((c) => (selected[c.category_id] = false));
                                            setCatSelected(selected);
                                            setPage(1);
                                        }}
                                    >
                                        Снять все
                                    </button>
                                </div>
                            </div>

                            <div style={{ marginBottom: 14 }}>
                                <div className="home19-label">Цена до</div>
                                <input
                                    type="number"
                                    value={priceMax}
                                    onChange={(e) => {
                                        setPriceMax(Number(e.target.value || 0));
                                        setPage(1);
                                    }}
                                    className="home19-input w-100"
                                />
                            </div>

                            <button
                                type="button"
                                className="home19-btn home19-btn-primary w-100"
                                onClick={() => {
                                    setSearch("");
                                    const selected: Record<number, boolean> = {};
                                    categories.forEach((c) => (selected[c.category_id] = true));
                                    setCatSelected(selected);
                                    setPriceMax(999999);
                                    setSort("pop");
                                    setPage(1);
                                }}
                            >
                                Сбросить все
                            </button>
                        </div>
                    </aside>

                    {/* ===== RIGHT: PRODUCTS ===== */}
                    <main className="home19-card">
                        <div className="home19-cardhead d-flex justify-content-between align-items-center gap-3">
                            <span className="home19-cardtitle">Товары ({filtered.length})</span>

                            <div className="home19-pager">
                                <button
                                    className="home19-btn home19-btn-ghost"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                >
                                    ‹
                                </button>
                                <span className="home19-pagertext">
                  {page} / {pages}
                </span>
                                <button
                                    className="home19-btn home19-btn-ghost"
                                    disabled={page >= pages}
                                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                                >
                                    ›
                                </button>
                            </div>
                        </div>

                        <div className="home19-cardbody">
                            <div className="home19-divider" />

                            {productsLoading && <div>Загружаем товары...</div>}
                            {productsError && <div className="home19-error">{productsError}</div>}

                            {!productsLoading && !productsError && pageItems.length === 0 && (
                                <div>Ничего не найдено по выбранным фильтрам.</div>
                            )}

                            <div className="home19-grid">
                                {pageItems.map((p) => (
                                    <div key={p.product_id} className="home19-product">
                                        <div className="home19-product-image">PHOTO</div>
                                        <div className="home19-product-title">{p.model}</div>

                                        <div className="home19-product-desc">{p.description ?? "—"}</div>

                                        <div className="home19-product-price">
                                            <div>
                                                Цена: <b>{p.price_current}</b> BYN
                                            </div>
                                            {p.new_price != null && <div className="home19-product-old">Старая: {p.new_price} BYN</div>}
                                        </div>

                                        <div style={{ marginTop: 10, fontWeight: 800, color: "rgba(33, 15, 18, 0.72)" }}>
                                            Категория: {p.category?.name ?? `#${p.category?.category_id ?? "—"}`}
                                        </div>

                                        <div className="home19-product-actions">
                                            <Link className="home19-link" href={`/product/${p.product_id}`}>
                                                Открыть
                                            </Link>

                                            <button
                                                type="button"
                                                className="home19-btn home19-btn-primary"
                                                onClick={() => {
                                                    addToCart({
                                                        id: p.product_id,
                                                        name: p.model,
                                                        price: p.price_current,
                                                    });
                                                }}
                                            >
                                                В корзину
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* pagination buttons */}
                            {pages > 1 && (
                                <div style={{ marginTop: 14, display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    {Array.from({ length: pages }, (_, i) => i + 1).map((pnum) => (
                                        <button
                                            key={pnum}
                                            onClick={() => setPage(pnum)}
                                            className={`home19-btn home19-btn-ghost ${pnum === page ? "home19-pagebtn-active" : ""}`}
                                        >
                                            {pnum}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </main>
                </div>
            </div>

            <style jsx global>{`
                @import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Cormorant+Garamond:wght@400;600;700&display=swap");

                * {
                    font-family: sans-serif;
                }
                body{
                    background: #ffc000;
                }

                .home19-page {
                    min-height: 100vh;
                    font-family: sans-serif;
                    
                    background: #ff7c00;
                    position: relative;
                }

                .home19-page::before {
                    content: "";
                    position: fixed;
                    inset: 0;
                    pointer-events: none;
                    background: radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.35), transparent 45%),
                    radial-gradient(circle at 80% 30%, rgba(255, 255, 255, 0.25), transparent 45%),
                    repeating-radial-gradient(circle at 30% 40%, rgba(111, 31, 42, 0.03) 0 1px, transparent 1px 9px);
                    mix-blend-mode: multiply;
                    opacity: 0.35;
                }

                .home19-container {
                    position: relative;
                    z-index: 1;
                }

                .home19-header {
                    display: flex;
                    justify-content: space-between;
                    gap: 12px;
                    align-items: center;
                    padding: 14px 16px;
                    border-radius: 22px;
                    background: rgba(255, 255, 255, 0.65);
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    box-shadow: 0 18px 44px rgba(20, 8, 12, 0.1);
                    backdrop-filter: blur(6px);
                }

                .home19-brand {

                    font-weight: 700;
                    letter-spacing: 0.1em;
                    text-transform: uppercase;
                    color: #04859D;
                    text-decoration: none;
                }

                .home19-header-right {
                    display: flex;
                    gap: 10px;
                    align-items: center;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                }

                .home19-input,
                .home19-select {
                    border-radius: 16px;
                    border: 1px solid rgba(111, 31, 42, 0.16);
                    background: rgba(255, 250, 246, 0.86);
                    box-shadow: 0 12px 26px rgba(20, 8, 12, 0.06);
                    padding: 8px 10px;
                    outline: none;
                }

                .home19-input:focus,
                .home19-select:focus {
                    border-color: rgba(185, 76, 92, 0.28);
                    box-shadow: 0 0 0 0.2rem rgba(185, 76, 92, 0.12), 0 12px 26px rgba(20, 8, 12, 0.06);
                }

                .home19-cartlink {
                    font-weight: 900;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    font-size: 0.82rem;
                    color: rgba(111, 31, 42, 0.92);
                    text-decoration: none;
                    padding: 8px 12px;
                    border-radius: 16px;
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    background: rgba(255, 255, 255, 0.55);
                }

                .home19-divider {
                    height: 1px;
                    margin: 16px 0;
                    background: linear-gradient(90deg, transparent, rgba(111, 31, 42, 0.24), transparent);
                }

                .home19-layout {
                    display: grid;
                    grid-template-columns: 320px 1fr;
                    gap: 20px;
                }

                @media (max-width: 991px) {
                    .home19-layout {
                        grid-template-columns: 1fr;
                    }
                }

                .home19-card {
                    border-radius: 6px;
                    background: radial-gradient(circle at 18% 10%, rgba(185, 76, 92, 0.12), transparent 55%),
                    rgba(255, 255, 255, 0.66);
                    box-shadow: 0 18px 44px rgba(20, 8, 12, 0.1), 0 0 0 1px rgba(111, 31, 42, 0.1);
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    outline: 3px solid rgba(111, 31, 42, 0.06);
                    outline-offset: -12px;
                    backdrop-filter: blur(6px);
                    overflow: hidden;
                }

                .home19-cardhead {
                    padding: 14px 16px;
                    background: linear-gradient(180deg, rgba(250, 230, 232, 0.55), rgba(255, 255, 255, 0));
                    border-bottom: 1px solid rgba(111, 31, 42, 0.12);

                    font-weight: 700;
                    letter-spacing: 0.1em;
                    text-transform: uppercase;
                    color: rgba(111, 31, 42, 0.86);
                }

                .home19-cardtitle {

                    font-weight: 700;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                }

                .home19-cardbody {
                    padding: 16px;
                }

                .home19-label {
                    font-weight: 900;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                    font-size: 0.82rem;
                    color: rgba(111, 31, 42, 0.84);
                    margin-bottom: 6px;
                }

                .home19-error {
                    margin-top: 8px;
                    font-weight: 800;
                    color: rgba(170, 30, 50, 0.92);
                }

                .home19-btn {
                    border-radius: 6px;
                    padding: 9px 12px;
                    font-weight: 900;
                    letter-spacing: 0.1em;
                    text-transform: uppercase;
                    font-size: 0.78rem;
                    border: 1px solid rgba(111, 31, 42, 0.16);
                    background: #04859D;
                    cursor: pointer;
                }

                .home19-btn:hover {
                    transform: translateY(-1px);
                    filter: saturate(1.02);
                }

                .home19-btn:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .home19-btn-primary {
                    color: #fff8f3;
                    border: 1px solid rgba(255, 255, 255, 0.22);
                    background: #04859D;
                    box-shadow: 0 18px 36px rgba(20, 8, 12, 0.14), 0 0 0 2px rgba(111, 31, 42, 0.1);
                    font-family: sans-serif;
                }

                .home19-btn-ghost {
                    background: rgba(255, 255, 255, 0.55);
                }

                .home19-pager {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .home19-pagertext {
                    font-weight: 900;
                    color: rgba(33, 15, 18, 0.72);
                }

                .home19-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 12px;
                }

                @media (max-width: 991px) {
                    .home19-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 575px) {
                    .home19-grid {
                        grid-template-columns: 1fr;
                    }
                }

                .home19-product {
                    border-radius: 18px;
                    background: rgba(255, 255, 255, 0.62);
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    box-shadow: 0 12px 26px rgba(20, 8, 12, 0.08);
                    padding: 14px;
                    transition: transform 120ms ease;
                }

                .home19-product:hover {
                    transform: translateY(-2px);
                }

                .home19-product-image {
                    width: 100%;
                    height: 250px;
                    background-color: #aca6a6;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    margin-bottom: 15px;
                }

                .home19-product-title {

                    font-weight: 700;
                    letter-spacing: 0.02em;
                    color: rgba(33, 15, 18, 0.92);
                }

                .home19-product-desc {
                    margin-top: 8px;
                    font-weight: 700;
                    font-size: 0.95rem;
                    color: rgba(33, 15, 18, 0.66);
                }

                .home19-product-price {
                    margin-top: 10px;
                    font-weight: 800;
                    color: rgba(33, 15, 18, 0.8);
                }

                .home19-product-old {
                    font-weight: 800;
                    opacity: 0.75;
                    text-decoration: line-through;
                }

                .home19-product-actions {
                    margin-top: 12px;
                    display: flex;
                    gap: 10px;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                }

                .home19-link {
                    font-weight: 900;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                    font-size: 0.78rem;
                    color: rgba(111, 31, 42, 0.92);
                    text-decoration: none;
                    padding: 8px 10px;
                    border-radius: 14px;
                    border: 1px solid rgba(111, 31, 42, 0.14);
                    background: rgba(255, 255, 255, 0.55);
                }

                .home19-pagebtn-active {
                    background: rgba(250, 230, 232, 0.85);
                    border-color: rgba(111, 31, 42, 0.22);
                }

                .w-100 {
                    width: 100%;
                }
            `}</style>
        </div>
    );
}
