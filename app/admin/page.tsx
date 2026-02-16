"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import api from "../../lib/api";
import { useRouter } from "next/navigation";

// ===================== TYPES =====================
type Brand = { id_brand: number; name: string };

type User = {
    user_id: number;
    email: string;
    password_hash: string;
    is_admin: boolean;
};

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
type OrderItem = {
    order_id: number;
    user?: User | null;
    status?: string | null;
    total_amount?: number | null;
    delivery_address?: string | null;
};


// ===================== CONSTS =====================
const CHOOSE = "__choose__";

// ===================== HELPERS =====================
function toNum(v: any): number | null {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

function normalizeBrand(x: any): Brand | null {
    const id = toNum(x?.id_brand ?? x?.idBrand ?? x?.id);
    if (id == null) return null;
    return { id_brand: id, name: String(x?.name ?? "") };
}

function normalizeUser(x: any): User | null {
    const id = toNum(x?.user_id ?? x?.userId ?? x?.id);
    if (id == null) return null;
    return {
        user_id: id,
        email: String(x?.email ?? ""),
        password_hash: String(x?.password_hash ?? x?.passwordHash ?? ""),
        is_admin: Boolean(x?.is_admin ?? x?.isAdmin ?? false),
    };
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

function normalizeProduct(x: any): Product | null {
    const id = toNum(x?.product_id ?? x?.productId ?? x?.id);
    if (id == null) return null;

    // model could be name/model
    const model = String(x?.model ?? x?.name ?? "");

    const priceCurrent = toNum(x?.price_current ?? x?.priceCurrent ?? x?.price ?? x?.priceNow);
    if (priceCurrent == null) return null;

    const newPrice = toNum(x?.new_price ?? x?.newPrice ?? x?.old_price ?? x?.oldPrice);

    const qty = toNum(x?.stock_quantity ?? x?.stockQuantity ?? x?.qty);

    const active = x?.is_active ?? x?.isActive ?? x?.active;
    const is_active = active == null ? true : Boolean(active);

    // category may be object or id
    const catRaw = x?.category ?? null;
    const categoryId =
        catRaw != null ? toNum(catRaw?.category_id ?? catRaw?.categoryId ?? catRaw?.id) : toNum(x?.category_id ?? x?.categoryId);
    const category =
        categoryId != null
            ? { category_id: categoryId, name: String(catRaw?.name ?? x?.category_name ?? "") }
            : null;

    // brand may be object or id_brand
    const brandRaw = x?.brand ?? null;
    const brandId =
        brandRaw != null
            ? toNum(brandRaw?.id_brand ?? brandRaw?.idBrand ?? brandRaw?.id)
            : toNum(x?.id_brand ?? x?.idBrand ?? x?.brand_id ?? x?.brandId);
    const brand =
        brandId != null ? { id_brand: brandId, name: String(brandRaw?.name ?? x?.brand_name ?? "") } : null;

    return {
        product_id: id,
        model,
        description: x?.description ?? null,
        price_current: priceCurrent,
        new_price: newPrice ?? null,
        stock_quantity: qty ?? null,
        is_active,
        category,
        brand,
    };
}
function normalizeOrder(x: any): OrderItem | null {
    const id = toNum(x?.order_id ?? x?.orderId ?? x?.id);
    if (id == null) return null;

    const user = normalizeUser(x?.user) ?? null;

    const status = x?.status != null ? String(x.status) : null;

    // BigDecimal может прийти как число или строка
    const totalRaw = x?.total_amount ?? x?.totalAmount ?? x?.total;
    const total = totalRaw == null ? null : toNum(totalRaw);

    const delivery = x?.delivery_address ?? x?.deliveryAddress ?? x?.address ?? null;

    return {
        order_id: id,
        user,
        status,
        total_amount: total,
        delivery_address: delivery != null ? String(delivery) : null,
    };
}


// из дерева/любого ответа делаем плоский уникальный список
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

        const subs = c.subcategories ?? [];
        for (const s of subs) visit(s);
    };

    for (const c of input) visit(c);

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

// порядок дерева для вывода (на основе parent_id из плоского списка)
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

function smallErr(msg: string) {
    return (
        <div className="small mt-2" style={{ color: "#ffb3a3" }}>
            {msg}
        </div>
    );
}

// ===================== PAGE =====================
export default function AdminPage() {
    const router = useRouter();
    // ---------- vintage styles ----------
    const panelStyle: React.CSSProperties = {
        background:
            "radial-gradient(circle at top, rgba(255,255,255,0.05), transparent 65%), rgba(25,12,5,0.97)",
        borderRadius: "20px",
        border: "1px solid rgba(180,130,70,0.85)",
        boxShadow: "0 0 40px rgba(0,0,0,0.85), 0 0 0 4px rgba(90,45,18,0.7)",
        paddingTop: "3.5rem",
    };

    const tabStyle: React.CSSProperties = {
        background: "linear-gradient(135deg, #f3d3a2, #c18746 40%, #7b4720 80%)",
        borderRadius: "30px",
        boxShadow: "0 10px 18px rgba(0,0,0,0.8), 0 0 0 3px rgba(255,240,210,0.6)",
        border: "1px solid rgba(90,40,10,0.9)",
        cursor: "pointer",
    };

    const sectionBoxStyle: React.CSSProperties = {
        borderRadius: "14px",
        border: "1px solid rgba(160,115,60,0.9)",
        background: "linear-gradient(135deg, rgba(40,20,8,0.98), rgba(20,10,4,0.98))",
        overflow: "hidden",
    };

    const sectionHeaderStyle: React.CSSProperties = {
        background: "linear-gradient(90deg, rgba(120,70,30,0.95), rgba(80,40,15,0.95))",
        borderBottom: "1px solid rgba(200,150,80,0.9)",
    };

    const inputStyle: React.CSSProperties = {
        backgroundColor: "rgba(15,7,3,0.95)",
        borderColor: "#9b6c3b",
        color: "#f8e3c1",
    };

    // ===================== TABS OPEN/CLOSE =====================
    const [brandsOpen, setBrandsOpen] = useState(true);
    const [usersOpen, setUsersOpen] = useState(true);
    const [categoriesOpen, setCategoriesOpen] = useState(true);
    const [productsOpen, setProductsOpen] = useState(true);
    const [ordersOpen, setOrdersOpen] = useState(true);

    // ===================== BRANDS STATE =====================
    const [brands, setBrands] = useState<Brand[]>([]);
    const [brandsLoading, setBrandsLoading] = useState(false);
    const [brandsError, setBrandsError] = useState<string | null>(null);

    const [brandMode, setBrandMode] = useState<"none" | "add" | "edit" | "delete">("none");

    const [brandNewName, setBrandNewName] = useState("");
    const [brandCreateError, setBrandCreateError] = useState<string | null>(null);
    const [brandCreating, setBrandCreating] = useState(false);

    const [brandEditId, setBrandEditId] = useState<string>(CHOOSE);
    const [brandEditName, setBrandEditName] = useState("");
    const [brandEditError, setBrandEditError] = useState<string | null>(null);
    const [brandEditing, setBrandEditing] = useState(false);

    const [brandDeleteId, setBrandDeleteId] = useState<string>(CHOOSE);
    const [brandDeleteError, setBrandDeleteError] = useState<string | null>(null);
    const [brandDeleting, setBrandDeleting] = useState(false);

    const brandById = useMemo(() => new Map(brands.map((b) => [String(b.id_brand), b])), [brands]);

    const fetchBrands = async () => {
        try {
            setBrandsLoading(true);
            setBrandsError(null);

            const res = await api.get("/brands");
            const raw = res.data;
            const list: any[] = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.content)
                    ? raw.content
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : Array.isArray(raw?.brands)
                            ? raw.brands
                            : [];

            const norm = list.map(normalizeBrand).filter(Boolean) as Brand[];
            setBrands(norm.sort((a, b) => a.name.localeCompare(b.name, "ru")));
            setBrandMode("none");
        } catch (e) {
            console.error(e);
            setBrandsError("Не удалось загрузить бренды. Проверь backend (GET /brands).");
            setBrands([]);
        } finally {
            setBrandsLoading(false);
        }
    };

    const createBrand = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = brandNewName.trim();
        if (!name) {
            setBrandCreateError("Введите название бренда.");
            return;
        }

        try {
            setBrandCreating(true);
            setBrandCreateError(null);

            const res = await api.post("/brands/create", { name });
            const created = normalizeBrand(res.data);
            if (!created) throw new Error("Bad brand response");

            setBrands((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, "ru")));
            setBrandMode("none");
            setBrandNewName("");
        } catch (e) {
            console.error(e);
            setBrandCreateError("Не удалось создать бренд. Проверь backend (POST /brands/create).");
        } finally {
            setBrandCreating(false);
        }
    };

    const selectBrandToEdit = (idStr: string) => {
        setBrandEditId(idStr);
        setBrandEditError(null);

        if (idStr === CHOOSE) {
            setBrandEditName("");
            return;
        }

        const b = brandById.get(idStr);
        setBrandEditName(b?.name ?? "");
    };

    const updateBrand = async (e: React.FormEvent) => {
        e.preventDefault();
        if (brandEditId === CHOOSE) {
            setBrandEditError("Сначала выберите бренд.");
            return;
        }

        const id = Number(brandEditId);
        if (!Number.isFinite(id)) {
            setBrandEditError("Некорректный id бренда.");
            return;
        }

        const name = brandEditName.trim();
        if (!name) {
            setBrandEditError("Название не может быть пустым.");
            return;
        }

        try {
            setBrandEditing(true);
            setBrandEditError(null);

            const res = await api.put(`/brands/${id}`, { name });
            const updated = normalizeBrand(res.data) ?? { id_brand: id, name };

            setBrands((prev) =>
                prev
                    .map((b) => (b.id_brand === id ? { ...b, name: updated.name } : b))
                    .sort((a, b) => a.name.localeCompare(b.name, "ru"))
            );

            setBrandMode("none");
            setBrandEditId(CHOOSE);
            setBrandEditName("");
        } catch (e) {
            console.error(e);
            setBrandEditError("Не удалось изменить бренд. Проверь backend (PUT /brands/{id}).");
        } finally {
            setBrandEditing(false);
        }
    };

    const deleteBrand = async (e: React.FormEvent) => {
        e.preventDefault();
        if (brandDeleteId === CHOOSE) {
            setBrandDeleteError("Сначала выберите бренд.");
            return;
        }

        const id = Number(brandDeleteId);
        if (!Number.isFinite(id)) {
            setBrandDeleteError("Некорректный id бренда.");
            return;
        }

        const name = brandById.get(String(id))?.name ?? "";
        if (!window.confirm(`Удалить бренд "${name}"?`)) return;

        try {
            setBrandDeleting(true);
            setBrandDeleteError(null);

            await api.delete(`/brands/${id}`);
            setBrands((prev) => prev.filter((b) => b.id_brand !== id));
            setBrandMode("none");
            setBrandDeleteId(CHOOSE);
        } catch (e) {
            console.error(e);
            setBrandDeleteError("Не удалось удалить бренд. Проверь backend (DELETE /brands/{id}).");
        } finally {
            setBrandDeleting(false);
        }
    };

    // ===================== USERS STATE =====================
    const [users, setUsers] = useState<User[]>([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState<string | null>(null);

    const [userMode, setUserMode] = useState<"none" | "edit" | "delete">("none");

    const [userEditId, setUserEditId] = useState<string>(CHOOSE);
    const [userEditEmail, setUserEditEmail] = useState("");
    const [userEditPassword, setUserEditPassword] = useState("");
    const [userEditIsAdmin, setUserEditIsAdmin] = useState(false);
    const [userEditError, setUserEditError] = useState<string | null>(null);
    const [userEditing, setUserEditing] = useState(false);

    const [userDeleteId, setUserDeleteId] = useState<string>(CHOOSE);
    const [userDeleteError, setUserDeleteError] = useState<string | null>(null);
    const [userDeleting, setUserDeleting] = useState(false);

    const userById = useMemo(() => new Map(users.map((u) => [String(u.user_id), u])), [users]);

    const fetchUsers = async () => {
        try {
            setUsersLoading(true);
            setUsersError(null);

            const res = await api.get("/users");
            const raw = res.data;

            const list: any[] = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.content)
                    ? raw.content
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : Array.isArray(raw?.users)
                            ? raw.users
                            : [];

            const norm = list.map(normalizeUser).filter(Boolean) as User[];
            setUsers(norm.sort((a, b) => a.email.localeCompare(b.email, "ru")));
            setUserMode("none");
        } catch (e) {
            console.error(e);
            setUsersError("Не удалось загрузить пользователей. Проверь backend (GET /users).");
            setUsers([]);
        } finally {
            setUsersLoading(false);
        }
    };

    const selectUserToEdit = (idStr: string) => {
        setUserEditId(idStr);
        setUserEditError(null);

        if (idStr === CHOOSE) {
            setUserEditEmail("");
            setUserEditPassword("");
            setUserEditIsAdmin(false);
            return;
        }

        const u = userById.get(idStr);
        setUserEditEmail(u?.email ?? "");
        setUserEditPassword(u?.password_hash ?? "");
        setUserEditIsAdmin(Boolean(u?.is_admin));
    };

    const updateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (userEditId === CHOOSE) {
            setUserEditError("Сначала выберите пользователя.");
            return;
        }

        const id = Number(userEditId);
        if (!Number.isFinite(id)) {
            setUserEditError("Некорректный id пользователя.");
            return;
        }

        const email = userEditEmail.trim();
        if (!email) {
            setUserEditError("Email не может быть пустым.");
            return;
        }

        const payload = {
            email,
            password_hash: userEditPassword,
            is_admin: userEditIsAdmin,
        };

        try {
            setUserEditing(true);
            setUserEditError(null);

            const res = await api.put(`/users/${id}`, payload);
            const updated = normalizeUser(res.data) ?? ({ user_id: id, ...payload } as any);

            setUsers((prev) =>
                prev
                    .map((u) => (u.user_id === id ? { ...u, ...updated } : u))
                    .sort((a, b) => a.email.localeCompare(b.email, "ru"))
            );

            setUserMode("none");
            setUserEditId(CHOOSE);
            setUserEditEmail("");
            setUserEditPassword("");
            setUserEditIsAdmin(false);
        } catch (e) {
            console.error(e);
            setUserEditError("Не удалось изменить пользователя. Проверь backend (PUT /users/{id}).");
        } finally {
            setUserEditing(false);
        }
    };

    const deleteUser = async (e: React.FormEvent) => {
        e.preventDefault();

        if (userDeleteId === CHOOSE) {
            setUserDeleteError("Сначала выберите пользователя.");
            return;
        }

        const id = Number(userDeleteId);
        if (!Number.isFinite(id)) {
            setUserDeleteError("Некорректный id пользователя.");
            return;
        }

        const email = userById.get(String(id))?.email ?? "";
        if (!window.confirm(`Удалить пользователя "${email}"?`)) return;

        try {
            setUserDeleting(true);
            setUserDeleteError(null);

            await api.delete(`/users/${id}`);
            setUsers((prev) => prev.filter((u) => u.user_id !== id));
            setUserMode("none");
            setUserDeleteId(CHOOSE);
        } catch (e) {
            console.error(e);
            setUserDeleteError("Не удалось удалить пользователя. Проверь backend (DELETE /users/{id}).");
        } finally {
            setUserDeleting(false);
        }
    };

    // ===================== CATEGORIES STATE =====================
    const [categories, setCategories] = useState<Category[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(false);
    const [categoriesError, setCategoriesError] = useState<string | null>(null);

    const [catMode, setCatMode] = useState<"none" | "add" | "edit" | "delete">("none");

    // add
    const [catNewName, setCatNewName] = useState("");
    const [catNewParentId, setCatNewParentId] = useState<string>(CHOOSE);
    const [catCreateError, setCatCreateError] = useState<string | null>(null);
    const [catCreating, setCatCreating] = useState(false);

    // edit
    const [catEditId, setCatEditId] = useState<string>(CHOOSE);
    const [catEditName, setCatEditName] = useState("");
    const [catEditParentId, setCatEditParentId] = useState<string>(CHOOSE);
    const [catEditError, setCatEditError] = useState<string | null>(null);
    const [catEditing, setCatEditing] = useState(false);

    // delete
    const [catDeleteId, setCatDeleteId] = useState<string>(CHOOSE);
    const [catDeleteError, setCatDeleteError] = useState<string | null>(null);
    const [catDeleting, setCatDeleting] = useState(false);

    const categoryById = useMemo(
        () => new Map(categories.map((c) => [String(c.category_id), c])),
        [categories]
    );
    const orderedCategories = useMemo(() => buildTreeOrder(categories), [categories]);

    // красивое имя категории: "Мебель / Кресла / Офисные"
    const categoryLabelById = useMemo(() => {
        const map = new Map<number, string>();
        const guard = new Set<number>();

        const labelOf = (id: number): string => {
            if (map.has(id)) return map.get(id)!;
            if (guard.has(id)) return `#${id}`; // защита от циклов
            guard.add(id);

            const c = categories.find((x) => x.category_id === id);
            if (!c) return `#${id}`;

            const parentId = c.parent?.category_id ?? null;
            const label = parentId ? `${labelOf(parentId)} / ${c.name}` : c.name;
            map.set(id, label);
            return label;
        };

        for (const c of categories) labelOf(c.category_id);
        return map;
    }, [categories]);

    const categoryOptions = useMemo(() => {
        return [...categories]
            .map((c) => ({ id: c.category_id, label: categoryLabelById.get(c.category_id) ?? c.name }))
            .sort((a, b) => a.label.localeCompare(b.label, "ru"));
    }, [categories, categoryLabelById]);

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
            setCatMode("none");
        } catch (e) {
            console.error(e);
            setCategoriesError("Не удалось загрузить категории. Проверь backend (GET /categories).");
            setCategories([]);
        } finally {
            setCategoriesLoading(false);
        }
    };

    const createCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = catNewName.trim();
        if (!name) {
            setCatCreateError("Введите название категории.");
            return;
        }

        const parentId = catNewParentId === CHOOSE ? null : Number(catNewParentId);

        try {
            setCatCreating(true);
            setCatCreateError(null);

            const payload: any = { name };
            if (parentId != null && Number.isFinite(parentId)) {
                payload.parent = { category_id: parentId };
            }

            const res = await api.post("/categories/create", payload);
            const created = normalizeCategory(res.data);
            if (!created) throw new Error("Bad category response");

            setCategories((prev) => {
                const next = [
                    ...prev,
                    { category_id: created.category_id, name: created.name, parent: created.parent ?? null },
                ];
                const uniq = new Map<number, Category>();
                for (const c of next) uniq.set(c.category_id, c);
                return Array.from(uniq.values()).sort((a, b) => a.name.localeCompare(b.name, "ru"));
            });

            setCatMode("none");
            setCatNewName("");
            setCatNewParentId(CHOOSE);
        } catch (e) {
            console.error(e);
            setCatCreateError("Не удалось создать категорию. Проверь backend (POST /categories/create).");
        } finally {
            setCatCreating(false);
        }
    };

    const selectCategoryToEdit = (idStr: string) => {
        setCatEditId(idStr);
        setCatEditError(null);

        if (idStr === CHOOSE) {
            setCatEditName("");
            setCatEditParentId(CHOOSE);
            return;
        }

        const c = categoryById.get(idStr);
        setCatEditName(c?.name ?? "");
        setCatEditParentId(c?.parent?.category_id != null ? String(c.parent.category_id) : CHOOSE);
    };

    const updateCategory = async (e: React.FormEvent) => {
        e.preventDefault();

        if (catEditId === CHOOSE) {
            setCatEditError("Сначала выберите категорию.");
            return;
        }

        const id = Number(catEditId);
        if (!Number.isFinite(id)) {
            setCatEditError("Некорректный id категории.");
            return;
        }

        const name = catEditName.trim();
        if (!name) {
            setCatEditError("Название не может быть пустым.");
            return;
        }

        const parentId = catEditParentId === CHOOSE ? null : Number(catEditParentId);
        if (parentId != null && parentId === id) {
            setCatEditError("Категория не может быть родителем самой себя.");
            return;
        }

        try {
            setCatEditing(true);
            setCatEditError(null);

            const payload: any = { name, parent: null };
            if (parentId != null && Number.isFinite(parentId)) payload.parent = { category_id: parentId };

            const res = await api.put(`/categories/${id}`, payload);
            const updated = normalizeCategory(res.data) ?? ({ category_id: id, name, parent: payload.parent } as any);

            setCategories((prev) =>
                prev
                    .map((c) => (c.category_id === id ? { ...c, name: updated.name, parent: updated.parent ?? null } : c))
                    .sort((a, b) => a.name.localeCompare(b.name, "ru"))
            );

            setCatMode("none");
            setCatEditId(CHOOSE);
            setCatEditName("");
            setCatEditParentId(CHOOSE);
        } catch (e) {
            console.error(e);
            setCatEditError("Не удалось изменить категорию. Проверь backend (PUT /categories/{id}).");
        } finally {
            setCatEditing(false);
        }
    };

    const deleteCategory = async (e: React.FormEvent) => {
        e.preventDefault();

        if (catDeleteId === CHOOSE) {
            setCatDeleteError("Сначала выберите категорию.");
            return;
        }

        const id = Number(catDeleteId);
        if (!Number.isFinite(id)) {
            setCatDeleteError("Некорректный id категории.");
            return;
        }

        const name = categoryById.get(String(id))?.name ?? "";
        if (!window.confirm(`Удалить категорию "${name}"?`)) return;

        try {
            setCatDeleting(true);
            setCatDeleteError(null);

            await api.delete(`/categories/${id}`);
            setCategories((prev) => prev.filter((c) => c.category_id !== id));

            setCatMode("none");
            setCatDeleteId(CHOOSE);
        } catch (e) {
            console.error(e);
            setCatDeleteError("Не удалось удалить категорию. Проверь backend (DELETE /categories/{id}).");
        } finally {
            setCatDeleting(false);
        }
    };

    // ===================== PRODUCTS STATE =====================
    const [products, setProducts] = useState<Product[]>([]);
    const [productsLoading, setProductsLoading] = useState(false);
    const [productsError, setProductsError] = useState<string | null>(null);

    const [productMode, setProductMode] = useState<"none" | "add" | "edit" | "delete">("none");

    // add
    const [prodNewModel, setProdNewModel] = useState("");
    const [prodNewPrice, setProdNewPrice] = useState("");
    const [prodNewNewPrice, setProdNewNewPrice] = useState("");
    const [prodNewQty, setProdNewQty] = useState("");
    const [prodNewActive, setProdNewActive] = useState(true);
    const [prodNewCategoryId, setProdNewCategoryId] = useState<string>(CHOOSE);
    const [prodNewBrandId, setProdNewBrandId] = useState<string>(CHOOSE);
    const [prodCreateError, setProdCreateError] = useState<string | null>(null);
    const [prodCreating, setProdCreating] = useState(false);

    // edit
    const [prodEditId, setProdEditId] = useState<string>(CHOOSE);
    const [prodEditModel, setProdEditModel] = useState("");
    const [prodEditPrice, setProdEditPrice] = useState("");
    const [prodEditNewPrice, setProdEditNewPrice] = useState("");
    const [prodEditQty, setProdEditQty] = useState("");
    const [prodEditActive, setProdEditActive] = useState(true);
    const [prodEditCategoryId, setProdEditCategoryId] = useState<string>(CHOOSE);
    const [prodEditBrandId, setProdEditBrandId] = useState<string>(CHOOSE);
    const [prodEditError, setProdEditError] = useState<string | null>(null);
    const [prodEditing, setProdEditing] = useState(false);

    // delete
    const [prodDeleteId, setProdDeleteId] = useState<string>(CHOOSE);
    const [prodDeleteError, setProdDeleteError] = useState<string | null>(null);
    const [prodDeleting, setProdDeleting] = useState(false);

    const productById = useMemo(() => new Map(products.map((p) => [String(p.product_id), p])), [products]);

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
            setProductMode("none");
        } catch (e) {
            console.error(e);
            setProductsError("Не удалось загрузить товары. Проверь backend (GET /products).");
            setProducts([]);
        } finally {
            setProductsLoading(false);
        }
    };

    const createProduct = async (e: React.FormEvent) => {
        e.preventDefault();

        const model = prodNewModel.trim();
        if (!model) return setProdCreateError("Введите название/модель товара.");

        const price_current = toNum(prodNewPrice);
        if (price_current == null) return setProdCreateError("Введите корректную цену (price_current).");

        const new_price = prodNewNewPrice.trim() ? toNum(prodNewNewPrice) : null;
        const stock_quantity = prodNewQty.trim() ? toNum(prodNewQty) : null;

        const catId = prodNewCategoryId === CHOOSE ? null : Number(prodNewCategoryId);
        const brId = prodNewBrandId === CHOOSE ? null : Number(prodNewBrandId);

        try {
            setProdCreating(true);
            setProdCreateError(null);

            // ВАЖНО:
            // Если на твоем бэке поля называются иначе — скажи, я мгновенно подстрою payload.
            const payload: any = {
                model,
                price_current,
                new_price,
                stock_quantity,
                is_active: prodNewActive,
                category: catId != null ? { category_id: catId } : null,
                brand: brId != null ? { id_brand: brId } : null,
            };

            const res = await api.post("/products/create", payload);
            const created = normalizeProduct(res.data);
            if (!created) throw new Error("Bad product response");

            setProducts((prev) => [...prev, created].sort((a, b) => a.model.localeCompare(b.model, "ru")));

            setProductMode("none");
            setProdNewModel("");
            setProdNewPrice("");
            setProdNewNewPrice("");
            setProdNewQty("");
            setProdNewActive(true);
            setProdNewCategoryId(CHOOSE);
            setProdNewBrandId(CHOOSE);
        } catch (e) {
            console.error(e);
            setProdCreateError("Не удалось создать товар. Проверь backend (POST /products/create).");
        } finally {
            setProdCreating(false);
        }
    };

    const selectProductToEdit = (idStr: string) => {
        setProdEditId(idStr);
        setProdEditError(null);

        if (idStr === CHOOSE) {
            setProdEditModel("");
            setProdEditPrice("");
            setProdEditNewPrice("");
            setProdEditQty("");
            setProdEditActive(true);
            setProdEditCategoryId(CHOOSE);
            setProdEditBrandId(CHOOSE);
            return;
        }

        const p = productById.get(idStr);
        if (!p) return;

        setProdEditModel(p.model ?? "");
        setProdEditPrice(String(p.price_current ?? ""));
        setProdEditNewPrice(p.new_price != null ? String(p.new_price) : "");
        setProdEditQty(p.stock_quantity != null ? String(p.stock_quantity) : "");
        setProdEditActive(Boolean(p.is_active));
        setProdEditCategoryId(p.category?.category_id != null ? String(p.category.category_id) : CHOOSE);
        setProdEditBrandId(p.brand?.id_brand != null ? String(p.brand.id_brand) : CHOOSE);
    };

    const updateProduct = async (e: React.FormEvent) => {
        e.preventDefault();

        if (prodEditId === CHOOSE) return setProdEditError("Сначала выберите товар.");

        const id = Number(prodEditId);
        if (!Number.isFinite(id)) return setProdEditError("Некорректный id товара.");

        const model = prodEditModel.trim();
        if (!model) return setProdEditError("Модель не может быть пустой.");

        const price_current = toNum(prodEditPrice);
        if (price_current == null) return setProdEditError("Введите корректную цену (price_current).");

        const new_price = prodEditNewPrice.trim() ? toNum(prodEditNewPrice) : null;
        const stock_quantity = prodEditQty.trim() ? toNum(prodEditQty) : null;

        const catId = prodEditCategoryId === CHOOSE ? null : Number(prodEditCategoryId);
        const brId = prodEditBrandId === CHOOSE ? null : Number(prodEditBrandId);

        try {
            setProdEditing(true);
            setProdEditError(null);

            const payload: any = {
                model,
                price_current,
                new_price,
                stock_quantity,
                is_active: prodEditActive,
                category: catId != null ? { category_id: catId } : null,
                brand: brId != null ? { id_brand: brId } : null,
            };

            const res = await api.put(`/products/${id}`, payload);
            const updated = normalizeProduct(res.data) ?? ({ product_id: id, ...payload } as any);

            setProducts((prev) =>
                prev
                    .map((p) => (p.product_id === id ? { ...p, ...updated } : p))
                    .sort((a, b) => a.model.localeCompare(b.model, "ru"))
            );

            setProductMode("none");
            setProdEditId(CHOOSE);
        } catch (e) {
            console.error(e);
            setProdEditError("Не удалось изменить товар. Проверь backend (PUT /products/{id}).");
        } finally {
            setProdEditing(false);
        }
    };

    const deleteProduct = async (e: React.FormEvent) => {
        e.preventDefault();

        if (prodDeleteId === CHOOSE) return setProdDeleteError("Сначала выберите товар.");

        const id = Number(prodDeleteId);
        if (!Number.isFinite(id)) return setProdDeleteError("Некорректный id товара.");

        const name = productById.get(String(id))?.model ?? "";
        if (!window.confirm(`Удалить товар "${name}"?`)) return;

        try {
            setProdDeleting(true);
            setProdDeleteError(null);

            await api.delete(`/products/${id}`);
            setProducts((prev) => prev.filter((p) => p.product_id !== id));

            setProductMode("none");
            setProdDeleteId(CHOOSE);
        } catch (e) {
            console.error(e);
            setProdDeleteError("Не удалось удалить товар. Проверь backend (DELETE /products/{id}).");
        } finally {
            setProdDeleting(false);
        }
    };

    // ===================== ORDERS STATE =====================
    const [orders, setOrders] = useState<OrderItem[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersError, setOrdersError] = useState<string | null>(null);

    const [orderMode, setOrderMode] = useState<"none" | "add" | "edit" | "delete">("none");

// add
    const [ordNewUserId, setOrdNewUserId] = useState<string>(CHOOSE);
    const [ordNewStatus, setOrdNewStatus] = useState("");
    const [ordNewTotal, setOrdNewTotal] = useState("");
    const [ordNewAddress, setOrdNewAddress] = useState("");
    const [ordCreateError, setOrdCreateError] = useState<string | null>(null);
    const [ordCreating, setOrdCreating] = useState(false);

// edit
    const [ordEditId, setOrdEditId] = useState<string>(CHOOSE);
    const [ordEditUserId, setOrdEditUserId] = useState<string>(CHOOSE);
    const [ordEditStatus, setOrdEditStatus] = useState("");
    const [ordEditTotal, setOrdEditTotal] = useState("");
    const [ordEditAddress, setOrdEditAddress] = useState("");
    const [ordEditError, setOrdEditError] = useState<string | null>(null);
    const [ordEditing, setOrdEditing] = useState(false);

// delete
    const [ordDeleteId, setOrdDeleteId] = useState<string>(CHOOSE);
    const [ordDeleteError, setOrdDeleteError] = useState<string | null>(null);
    const [ordDeleting, setOrdDeleting] = useState(false);

    const orderById = useMemo(() => new Map(orders.map((o) => [String(o.order_id), o])), [orders]);

    const fetchOrders = async () => {
        try {
            setOrdersLoading(true);
            setOrdersError(null);

            const res = await api.get("/orders");
            const raw = res.data;

            const list: any[] = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.content)
                    ? raw.content
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : Array.isArray(raw?.orders)
                            ? raw.orders
                            : [];

            const norm = list.map(normalizeOrder).filter(Boolean) as OrderItem[];
            // обычно удобно видеть свежие сверху
            norm.sort((a, b) => (b.order_id ?? 0) - (a.order_id ?? 0));

            setOrders(norm);
            setOrderMode("none");
        } catch (e) {
            console.error(e);
            setOrdersError("Не удалось загрузить заказы. Проверь backend (GET /orders).");
            setOrders([]);
        } finally {
            setOrdersLoading(false);
        }
    };

    const createOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (ordNewUserId === CHOOSE) {
            setOrdCreateError("Выберите пользователя (user_id).");
            return;
        }

        const uid = Number(ordNewUserId);
        if (!Number.isFinite(uid)) {
            setOrdCreateError("Некорректный user_id.");
            return;
        }

        const total = ordNewTotal.trim() ? toNum(ordNewTotal) : 0;
        if (total == null) {
            setOrdCreateError("Введите корректную сумму (total_amount).");
            return;
        }

        const payload: any = {
            user: { user_id: uid },
            status: ordNewStatus.trim() ? ordNewStatus.trim() : "NEW",
            total_amount: total,
            delivery_address: ordNewAddress.trim() ? ordNewAddress.trim() : null,
        };

        try {
            setOrdCreating(true);
            setOrdCreateError(null);

            const res = await api.post("/orders/create", payload);
            const created = normalizeOrder(res.data);
            if (!created) throw new Error("Bad order response");

            setOrders((prev) => [created, ...prev].sort((a, b) => (b.order_id ?? 0) - (a.order_id ?? 0)));

            setOrderMode("none");
            setOrdNewUserId(CHOOSE);
            setOrdNewStatus("");
            setOrdNewTotal("");
            setOrdNewAddress("");
        } catch (e) {
            console.error(e);
            setOrdCreateError("Не удалось создать заказ. Проверь backend (POST /orders/create).");
        } finally {
            setOrdCreating(false);
        }
    };

    const selectOrderToEdit = (idStr: string) => {
        setOrdEditId(idStr);
        setOrdEditError(null);

        if (idStr === CHOOSE) {
            setOrdEditUserId(CHOOSE);
            setOrdEditStatus("");
            setOrdEditTotal("");
            setOrdEditAddress("");
            return;
        }

        const o = orderById.get(idStr);
        if (!o) return;

        setOrdEditUserId(o.user?.user_id != null ? String(o.user.user_id) : CHOOSE);
        setOrdEditStatus(String(o.status ?? ""));
        setOrdEditTotal(o.total_amount != null ? String(o.total_amount) : "");
        setOrdEditAddress(String(o.delivery_address ?? ""));
    };

    const updateOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (ordEditId === CHOOSE) return setOrdEditError("Сначала выберите заказ.");

        const id = Number(ordEditId);
        if (!Number.isFinite(id)) return setOrdEditError("Некорректный id заказа.");

        if (ordEditUserId === CHOOSE) return setOrdEditError("Выберите пользователя (user_id).");
        const uid = Number(ordEditUserId);
        if (!Number.isFinite(uid)) return setOrdEditError("Некорректный user_id.");

        const status = ordEditStatus.trim();
        if (!status) return setOrdEditError("status не может быть пустым.");

        const total = ordEditTotal.trim() ? toNum(ordEditTotal) : 0;
        if (total == null) return setOrdEditError("Введите корректную сумму (total_amount).");

        const payload: any = {
            user: { user_id: uid },
            status,
            total_amount: total,
            delivery_address: ordEditAddress.trim() ? ordEditAddress.trim() : null,
        };

        try {
            setOrdEditing(true);
            setOrdEditError(null);

            const res = await api.put(`/orders/${id}`, payload);
            const updated = normalizeOrder(res.data) ?? ({ order_id: id, ...payload } as any);

            setOrders((prev) =>
                prev
                    .map((o) => (o.order_id === id ? { ...o, ...updated } : o))
                    .sort((a, b) => (b.order_id ?? 0) - (a.order_id ?? 0))
            );

            setOrderMode("none");
            setOrdEditId(CHOOSE);
        } catch (e) {
            console.error(e);
            setOrdEditError("Не удалось изменить заказ. Проверь backend (PUT /orders/{id}).");
        } finally {
            setOrdEditing(false);
        }
    };

    const deleteOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (ordDeleteId === CHOOSE) return setOrdDeleteError("Сначала выберите заказ.");

        const id = Number(ordDeleteId);
        if (!Number.isFinite(id)) return setOrdDeleteError("Некорректный id заказа.");

        const o = orderById.get(String(id));
        const label = o ? `#${o.order_id} (${o.user?.email ?? "без email"})` : `#${id}`;
        if (!window.confirm(`Удалить заказ ${label}?`)) return;

        try {
            setOrdDeleting(true);
            setOrdDeleteError(null);

            await api.delete(`/orders/${id}`);
            setOrders((prev) => prev.filter((x) => x.order_id !== id));

            setOrderMode("none");
            setOrdDeleteId(CHOOSE);
        } catch (e) {
            console.error(e);
            setOrdDeleteError("Не удалось удалить заказ. Проверь backend (DELETE /orders/{id}).");
        } finally {
            setOrdDeleting(false);
        }
    };


    // ===================== INIT LOAD =====================
    useEffect(() => {
        fetchBrands();
        fetchUsers();
        fetchCategories();
        fetchProducts();
        fetchOrders();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ===================== RENDER =====================
    return (
        <div
            className="min-vh-100 d-flex align-items-start justify-content-center py-5"
            style={{
                backgroundImage:
                    "linear-gradient(rgba(15,7,3,0.96), rgba(5,2,1,0.98)), url('https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg?auto=compress&cs=tinysrgb&w=1600')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                fontFamily: "'Playfair Display', 'Times New Roman', serif",
                color: "#f5e1c4",
            }}
        >
            <div className="container">
                <div className="mx-auto" style={{ maxWidth: "1000px" }}>
                    <div className="text-center mb-4">
                        <h1 className="h3 text-uppercase mb-2" style={{ letterSpacing: "0.18em", color: "#f1d3a4" }}>
                            Административная панель
                        </h1>
                        <p className="small mb-0" style={{ color: "#d7b78a", letterSpacing: "0.06em" }}>
                            Магазин мебели ROLMARK
                        </p>
                        <div className="mt-3 d-flex justify-content-center gap-2 flex-wrap">
                            <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => router.push("/admin-reports")}
                                style={{
                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                    borderColor: "#b27636",
                                    color: "#2b1204",
                                    fontWeight: 900,
                                    textTransform: "uppercase",
                                    minWidth: 200,
                                }}
                            >
                                Отчёты
                            </button>
                        </div>

                    </div>

                    {/* ===================== BRANDS PANEL ===================== */}
                    <div className="position-relative shadow-lg mb-4" style={panelStyle}>
                        <div className="position-absolute start-50 translate-middle-x" style={{ top: 0 }}>
                            <button
                                type="button"
                                onClick={() => setBrandsOpen((p) => !p)}
                                className="border-0 p-0 bg-transparent"
                                aria-expanded={brandsOpen}
                            >
                                <div className="px-5 py-2" style={tabStyle}>
                  <span
                      style={{
                          fontSize: "0.95rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.22em",
                          color: "#3b1b07",
                          fontWeight: 700,
                      }}
                  >
                    Бренды
                  </span>
                                    <span style={{ marginLeft: 10, fontSize: "0.8rem", color: "#4a240b" }}>{brandsOpen ? "▲" : "▼"}</span>
                                </div>
                            </button>
                        </div>

                        {brandsOpen && (
                            <div className="px-4 px-md-5 pb-4 pb-md-5 pt-2">
                                {brandsLoading && <p className="small text-center mb-3">Загружаем бренды...</p>}
                                {brandsError && (
                                    <p className="small text-center mb-3" style={{ color: "#ffb3a3" }}>
                                        {brandsError}
                                    </p>
                                )}

                                <div className="mb-3" style={sectionBoxStyle}>
                                    <div className="d-flex justify-content-between px-3 py-2" style={sectionHeaderStyle}>
                    <span className="small" style={{ textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6deb8" }}>
                      Таблица брендов
                    </span>
                                        <span className="small" style={{ color: "#f0d6aa", opacity: 0.8 }}>
                      Всего: {brands.length}
                    </span>
                                    </div>

                                    <div className="table-responsive">
                                        <table className="table table-sm mb-0 align-middle">
                                            <thead>
                                            <tr style={{ background: "rgba(60,30,12,0.5)" }}>
                                                <th style={{ color: "#1f1fb5", width: "15%" }}>#ID</th>
                                                <th style={{ color: "#1f1fb5" }}>Бренд</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {brands.length === 0 && !brandsLoading && !brandsError && (
                                                <tr>
                                                    <td colSpan={2} style={{ color: "#1f1fb5", textAlign: "center", padding: 12 }}>
                                                        Брендов пока нет.
                                                    </td>
                                                </tr>
                                            )}

                                            {brands.map((b) => (
                                                <tr key={b.id_brand}>
                                                    <td style={{ color: "#1f1fb5" }}>{b.id_brand}</td>
                                                    <td style={{ color: "#1f1fb5", fontWeight: 600 }}>{b.name}</td>
                                                </tr>
                                            ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {brandMode === "none" && (
                                    <div className="d-flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={() => {
                                                setBrandMode("add");
                                                setBrandNewName("");
                                                setBrandCreateError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                borderColor: "#b27636",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 210,
                                            }}
                                        >
                                            Добавить бренд
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={brands.length === 0}
                                            onClick={() => {
                                                setBrandMode("edit");
                                                setBrandEditId(CHOOSE);
                                                setBrandEditName("");
                                                setBrandEditError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #b48f5b, #6f4a23)",
                                                borderColor: "#8f6732",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 220,
                                                opacity: brands.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Изменить бренд
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={brands.length === 0}
                                            onClick={() => {
                                                setBrandMode("delete");
                                                setBrandDeleteId(CHOOSE);
                                                setBrandDeleteError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                borderColor: "#a04a3c",
                                                color: "#2b1204",
                                                fontWeight: 900,
                                                textTransform: "uppercase",
                                                minWidth: 210,
                                                opacity: brands.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Удалить бренд
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={fetchBrands}
                                            style={{
                                                background: "linear-gradient(135deg, #555555, #333333)",
                                                borderColor: "#444444",
                                                color: "#f5e1c4",
                                                minWidth: 130,
                                            }}
                                        >
                                            Обновить
                                        </button>
                                    </div>
                                )}

                                {brandMode === "add" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={createBrand}>
                                        <label className="small">Название бренда:</label>
                                        <input
                                            className="form-control form-control-sm"
                                            style={inputStyle}
                                            value={brandNewName}
                                            onChange={(e) => setBrandNewName(e.target.value)}
                                        />
                                        {brandCreateError && smallErr(brandCreateError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={brandCreating}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 150,
                                                    opacity: brandCreating ? 0.7 : 1,
                                                }}
                                            >
                                                {brandCreating ? "Добавляем..." : "Добавить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setBrandMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {brandMode === "edit" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={updateBrand}>
                                        <label className="small">Выберите бренд:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={brandEditId}
                                            onChange={(e) => selectBrandToEdit(e.target.value)}
                                        >
                                            <option value={CHOOSE}>-- Выберите бренд --</option>
                                            {brands.map((b) => (
                                                <option key={b.id_brand} value={String(b.id_brand)}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>

                                        {brandEditId !== CHOOSE && (
                                            <>
                                                <label className="small mt-2">Новое название:</label>
                                                <input
                                                    className="form-control form-control-sm"
                                                    style={inputStyle}
                                                    value={brandEditName}
                                                    onChange={(e) => setBrandEditName(e.target.value)}
                                                />
                                            </>
                                        )}

                                        {brandEditError && smallErr(brandEditError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={brandEditing}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: brandEditing ? 0.7 : 1,
                                                }}
                                            >
                                                {brandEditing ? "Сохраняем..." : "Изменить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setBrandMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {brandMode === "delete" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={deleteBrand}>
                                        <label className="small">Выберите бренд для удаления:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={brandDeleteId}
                                            onChange={(e) => {
                                                setBrandDeleteId(e.target.value);
                                                setBrandDeleteError(null);
                                            }}
                                        >
                                            <option value={CHOOSE}>-- Выберите бренд --</option>
                                            {brands.map((b) => (
                                                <option key={b.id_brand} value={String(b.id_brand)}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>

                                        {brandDeleteError && smallErr(brandDeleteError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={brandDeleting}
                                                style={{
                                                    background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                    borderColor: "#a04a3c",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: brandDeleting ? 0.7 : 1,
                                                }}
                                            >
                                                {brandDeleting ? "Удаляем..." : "Удалить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setBrandMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ===================== USERS PANEL ===================== */}
                    <div className="position-relative shadow-lg mb-4" style={panelStyle}>
                        <div className="position-absolute start-50 translate-middle-x" style={{ top: 0 }}>
                            <button
                                type="button"
                                onClick={() => setUsersOpen((p) => !p)}
                                className="border-0 p-0 bg-transparent"
                                aria-expanded={usersOpen}
                            >
                                <div className="px-5 py-2" style={tabStyle}>
                  <span
                      style={{
                          fontSize: "0.95rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.22em",
                          color: "#3b1b07",
                          fontWeight: 700,
                      }}
                  >
                    Пользователи
                  </span>
                                    <span style={{ marginLeft: 10, fontSize: "0.8rem", color: "#4a240b" }}>{usersOpen ? "▲" : "▼"}</span>
                                </div>
                            </button>
                        </div>

                        {usersOpen && (
                            <div className="px-4 px-md-5 pb-4 pb-md-5 pt-2">
                                {usersLoading && <p className="small text-center mb-3">Загружаем пользователей...</p>}
                                {usersError && (
                                    <p className="small text-center mb-3" style={{ color: "#ffb3a3" }}>
                                        {usersError}
                                    </p>
                                )}

                                <div className="mb-3" style={sectionBoxStyle}>
                                    <div className="d-flex justify-content-between px-3 py-2" style={sectionHeaderStyle}>
                    <span className="small" style={{ textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6deb8" }}>
                      Таблица пользователей
                    </span>
                                        <span className="small" style={{ color: "#f0d6aa", opacity: 0.8 }}>
                      Всего: {users.length}
                    </span>
                                    </div>

                                    <div className="table-responsive">
                                        <table className="table table-sm mb-0 align-middle">
                                            <thead>
                                            <tr style={{ background: "rgba(60,30,12,0.5)" }}>
                                                <th style={{ color: "#1f1fb5", width: "15%" }}>#ID</th>
                                                <th style={{ color: "#1f1fb5" }}>Email</th>
                                                <th style={{ color: "#1f1fb5", width: "20%" }}>Админ</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {users.length === 0 && !usersLoading && !usersError && (
                                                <tr>
                                                    <td colSpan={3} style={{ color: "#1f1fb5", textAlign: "center", padding: 12 }}>
                                                        Пользователей пока нет.
                                                    </td>
                                                </tr>
                                            )}

                                            {users.map((u) => (
                                                <tr key={u.user_id}>
                                                    <td style={{ color: "#1f1fb5" }}>{u.user_id}</td>
                                                    <td style={{ color: "#1f1fb5", fontWeight: 600 }}>{u.email}</td>
                                                    <td style={{ color: "#1f1fb5" }}>{u.is_admin ? "Да" : "Нет"}</td>
                                                </tr>
                                            ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {userMode === "none" && (
                                    <div className="d-flex flex-wrap gap-2">


                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={users.length === 0}
                                            onClick={() => {
                                                setUserMode("delete");
                                                setUserDeleteId(CHOOSE);
                                                setUserDeleteError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                borderColor: "#a04a3c",
                                                color: "#2b1204",
                                                fontWeight: 900,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                                opacity: users.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Удалить пользователя
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={fetchUsers}
                                            style={{
                                                background: "linear-gradient(135deg, #555555, #333333)",
                                                borderColor: "#444444",
                                                color: "#f5e1c4",
                                                minWidth: 130,
                                            }}
                                        >
                                            Обновить
                                        </button>
                                    </div>
                                )}

                                {userMode === "edit" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={updateUser}>
                                        <label className="small">Выберите пользователя:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={userEditId}
                                            onChange={(e) => selectUserToEdit(e.target.value)}
                                        >
                                            <option value={CHOOSE}>-- Выберите пользователя --</option>
                                            {users.map((u) => (
                                                <option key={u.user_id} value={String(u.user_id)}>
                                                    {u.email} (id: {u.user_id})
                                                </option>
                                            ))}
                                        </select>

                                        {userEditId !== CHOOSE && (
                                            <>
                                                <label className="small mt-2">Email:</label>
                                                <input
                                                    className="form-control form-control-sm"
                                                    style={inputStyle}
                                                    value={userEditEmail}
                                                    onChange={(e) => setUserEditEmail(e.target.value)}
                                                />

                                                <label className="small mt-2">Password hash (как в БД):</label>
                                                <input
                                                    className="form-control form-control-sm"
                                                    style={inputStyle}
                                                    value={userEditPassword}
                                                    onChange={(e) => setUserEditPassword(e.target.value)}
                                                />

                                                <div className="form-check mt-2">
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        checked={userEditIsAdmin}
                                                        onChange={(e) => setUserEditIsAdmin(e.target.checked)}
                                                        id="isAdminCheck"
                                                    />
                                                    <label className="form-check-label small" htmlFor="isAdminCheck" style={{ color: "#f8e3c1" }}>
                                                        Администратор
                                                    </label>
                                                </div>
                                            </>
                                        )}

                                        {userEditError && smallErr(userEditError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={userEditing}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 180,
                                                    opacity: userEditing ? 0.7 : 1,
                                                }}
                                            >
                                                {userEditing ? "Сохраняем..." : "Изменить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setUserMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {userMode === "delete" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={deleteUser}>
                                        <label className="small">Выберите пользователя для удаления:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={userDeleteId}
                                            onChange={(e) => {
                                                setUserDeleteId(e.target.value);
                                                setUserDeleteError(null);
                                            }}
                                        >
                                            <option value={CHOOSE}>-- Выберите пользователя --</option>
                                            {users.map((u) => (
                                                <option key={u.user_id} value={String(u.user_id)}>
                                                    {u.email} (id: {u.user_id})
                                                </option>
                                            ))}
                                        </select>

                                        {userDeleteError && smallErr(userDeleteError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={userDeleting}
                                                style={{
                                                    background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                    borderColor: "#a04a3c",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 190,
                                                    opacity: userDeleting ? 0.7 : 1,
                                                }}
                                            >
                                                {userDeleting ? "Удаляем..." : "Удалить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setUserMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ===================== CATEGORIES PANEL ===================== */}
                    <div className="position-relative shadow-lg mb-4" style={panelStyle}>
                        <div className="position-absolute start-50 translate-middle-x" style={{ top: 0 }}>
                            <button
                                type="button"
                                onClick={() => setCategoriesOpen((p) => !p)}
                                className="border-0 p-0 bg-transparent"
                                aria-expanded={categoriesOpen}
                            >
                                <div className="px-5 py-2" style={tabStyle}>
                  <span
                      style={{
                          fontSize: "0.95rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.22em",
                          color: "#3b1b07",
                          fontWeight: 700,
                      }}
                  >
                    Категории / Подкатегории
                  </span>
                                    <span style={{ marginLeft: 10, fontSize: "0.8rem", color: "#4a240b" }}>
                    {categoriesOpen ? "▲" : "▼"}
                  </span>
                                </div>
                            </button>
                        </div>

                        {categoriesOpen && (
                            <div className="px-4 px-md-5 pb-4 pb-md-5 pt-2">
                                {categoriesLoading && <p className="small text-center mb-3">Загружаем категории...</p>}
                                {categoriesError && (
                                    <p className="small text-center mb-3" style={{ color: "#ffb3a3" }}>
                                        {categoriesError}
                                    </p>
                                )}

                                <div className="mb-3" style={sectionBoxStyle}>
                                    <div className="d-flex justify-content-between px-3 py-2" style={sectionHeaderStyle}>
                    <span className="small" style={{ textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6deb8" }}>
                      Таблица категорий
                    </span>
                                        <span className="small" style={{ color: "#f0d6aa", opacity: 0.8 }}>
                      Всего: {categories.length}
                    </span>
                                    </div>

                                    <div className="table-responsive">
                                        <table className="table table-sm mb-0 align-middle">
                                            <thead>
                                            <tr style={{ background: "rgba(60,30,12,0.5)" }}>
                                                <th style={{ color: "#1f1fb5", width: "15%" }}>#ID</th>
                                                <th style={{ color: "#1f1fb5" }}>Категория</th>
                                                <th style={{ color: "#1f1fb5", width: "30%" }}>Родитель</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {categories.length === 0 && !categoriesLoading && !categoriesError && (
                                                <tr>
                                                    <td colSpan={3} style={{ color: "#1f1fb5", textAlign: "center", padding: 12 }}>
                                                        Категорий пока нет.
                                                    </td>
                                                </tr>
                                            )}

                                            {orderedCategories.map(({ c }) => {
                                                const parentName =
                                                    c.parent?.category_id != null
                                                        ? categoryById.get(String(c.parent.category_id))?.name ?? `#${c.parent.category_id}`
                                                        : "—";
                                                return (
                                                    <tr key={c.category_id}>
                                                        <td style={{ color: "#1f1fb5" }}>{c.category_id}</td>
                                                        <td style={{ color: "#1f1fb5", fontWeight: 600 }}>{c.name}</td>
                                                        <td style={{ color: "#1f1fb5" }}>{parentName}</td>
                                                    </tr>
                                                );
                                            })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {catMode === "none" && (
                                    <div className="d-flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={() => {
                                                setCatMode("add");
                                                setCatNewName("");
                                                setCatNewParentId(CHOOSE);
                                                setCatCreateError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                borderColor: "#b27636",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 260,
                                            }}
                                        >
                                            Добавить категорию
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={categories.length === 0}
                                            onClick={() => {
                                                setCatMode("edit");
                                                setCatEditId(CHOOSE);
                                                setCatEditName("");
                                                setCatEditParentId(CHOOSE);
                                                setCatEditError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #b48f5b, #6f4a23)",
                                                borderColor: "#8f6732",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 260,
                                                opacity: categories.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Изменить категорию
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={categories.length === 0}
                                            onClick={() => {
                                                setCatMode("delete");
                                                setCatDeleteId(CHOOSE);
                                                setCatDeleteError(null);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                borderColor: "#a04a3c",
                                                color: "#2b1204",
                                                fontWeight: 900,
                                                textTransform: "uppercase",
                                                minWidth: 260,
                                                opacity: categories.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Удалить категорию
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={fetchCategories}
                                            style={{
                                                background: "linear-gradient(135deg, #555555, #333333)",
                                                borderColor: "#444444",
                                                color: "#f5e1c4",
                                                minWidth: 130,
                                            }}
                                        >
                                            Обновить
                                        </button>
                                    </div>
                                )}

                                {catMode === "add" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={createCategory}>
                                        <label className="small">Название категории:</label>
                                        <input
                                            className="form-control form-control-sm"
                                            style={inputStyle}
                                            value={catNewName}
                                            onChange={(e) => setCatNewName(e.target.value)}
                                        />

                                        <label className="small mt-2">Родитель (если подкатегория):</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={catNewParentId}
                                            onChange={(e) => setCatNewParentId(e.target.value)}
                                        >
                                            <option value={CHOOSE}>— Без родителя (корневая) —</option>
                                            {categoryOptions.map((o) => (
                                                <option key={o.id} value={String(o.id)}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>

                                        {catCreateError && smallErr(catCreateError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={catCreating}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 160,
                                                    opacity: catCreating ? 0.7 : 1,
                                                }}
                                            >
                                                {catCreating ? "Добавляем..." : "Добавить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setCatMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {catMode === "edit" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={updateCategory}>
                                        <label className="small">Выберите категорию:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={catEditId}
                                            onChange={(e) => selectCategoryToEdit(e.target.value)}
                                        >
                                            <option value={CHOOSE}>-- Выберите категорию --</option>
                                            {categoryOptions.map((o) => (
                                                <option key={o.id} value={String(o.id)}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>

                                        {catEditId !== CHOOSE && (
                                            <>
                                                <label className="small mt-2">Новое название:</label>
                                                <input
                                                    className="form-control form-control-sm"
                                                    style={inputStyle}
                                                    value={catEditName}
                                                    onChange={(e) => setCatEditName(e.target.value)}
                                                />

                                                <label className="small mt-2">Родитель:</label>
                                                <select
                                                    className="form-select form-select-sm"
                                                    style={inputStyle}
                                                    value={catEditParentId}
                                                    onChange={(e) => setCatEditParentId(e.target.value)}
                                                >
                                                    <option value={CHOOSE}>— Без родителя —</option>
                                                    {categoryOptions
                                                        .filter((o) => String(o.id) !== catEditId)
                                                        .map((o) => (
                                                            <option key={o.id} value={String(o.id)}>
                                                                {o.label}
                                                            </option>
                                                        ))}
                                                </select>
                                            </>
                                        )}

                                        {catEditError && smallErr(catEditError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={catEditing}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: catEditing ? 0.7 : 1,
                                                }}
                                            >
                                                {catEditing ? "Сохраняем..." : "Изменить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setCatMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {catMode === "delete" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={deleteCategory}>
                                        <label className="small">Выберите категорию для удаления:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={catDeleteId}
                                            onChange={(e) => {
                                                setCatDeleteId(e.target.value);
                                                setCatDeleteError(null);
                                            }}
                                        >
                                            <option value={CHOOSE}>-- Выберите категорию --</option>
                                            {categoryOptions.map((o) => (
                                                <option key={o.id} value={String(o.id)}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>

                                        {catDeleteError && smallErr(catDeleteError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={catDeleting}
                                                style={{
                                                    background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                    borderColor: "#a04a3c",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: catDeleting ? 0.7 : 1,
                                                }}
                                            >
                                                {catDeleting ? "Удаляем..." : "Удалить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setCatMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>
                    {/* ===================== ORDERS PANEL ===================== */}
                    <div className="position-relative shadow-lg mb-4" style={panelStyle}>
                        <div className="position-absolute start-50 translate-middle-x" style={{ top: 0 }}>
                            <button
                                type="button"
                                onClick={() => setOrdersOpen((p) => !p)}
                                className="border-0 p-0 bg-transparent"
                                aria-expanded={ordersOpen}
                            >
                                <div className="px-5 py-2" style={tabStyle}>
                <span
                    style={{
                        fontSize: "0.95rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.22em",
                        color: "#3b1b07",
                        fontWeight: 700,
                    }}
                >
                    Заказы
                </span>
                                    <span style={{ marginLeft: 10, fontSize: "0.8rem", color: "#4a240b" }}>
                    {ordersOpen ? "▲" : "▼"}
                </span>
                                </div>
                            </button>
                        </div>

                        {ordersOpen && (
                            <div className="px-4 px-md-5 pb-4 pb-md-5 pt-2">
                                {ordersLoading && <p className="small text-center mb-3">Загружаем заказы...</p>}
                                {ordersError && (
                                    <p className="small text-center mb-3" style={{ color: "#ffb3a3" }}>
                                        {ordersError}
                                    </p>
                                )}

                                <div className="mb-3" style={sectionBoxStyle}>
                                    <div className="d-flex justify-content-between px-3 py-2" style={sectionHeaderStyle}>
                    <span className="small" style={{ textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6deb8" }}>
                        Таблица заказов
                    </span>
                                        <span className="small" style={{ color: "#f0d6aa", opacity: 0.8 }}>
                        Всего: {orders.length}
                    </span>
                                    </div>

                                    <div className="table-responsive">
                                        <table className="table table-sm mb-0 align-middle">
                                            <thead>
                                            <tr style={{ background: "rgba(60,30,12,0.5)" }}>
                                                <th style={{ color: "#1f1fb5", width: "10%" }}>#ID</th>
                                                <th style={{ color: "#1f1fb5", width: "26%" }}>Пользователь</th>
                                                <th style={{ color: "#1f1fb5", width: "14%" }}>Статус</th>
                                                <th style={{ color: "#1f1fb5", width: "14%" }}>Сумма</th>
                                                <th style={{ color: "#1f1fb5" }}>Адрес доставки</th>
                                            </tr>
                                            </thead>

                                            <tbody>
                                            {orders.length === 0 && !ordersLoading && !ordersError && (
                                                <tr>
                                                    <td colSpan={5} style={{ color: "#1f1fb5", textAlign: "center", padding: 12 }}>
                                                        Заказов пока нет.
                                                    </td>
                                                </tr>
                                            )}

                                            {orders.map((o) => (
                                                <tr key={o.order_id}>
                                                    <td style={{ color: "#1f1fb5" }}>{o.order_id}</td>
                                                    <td style={{ color: "#1f1fb5", fontWeight: 600 }}>
                                                        {o.user?.email ?? "—"}{" "}
                                                        <span style={{ opacity: 0.8 }}>
                                            {o.user?.user_id != null ? `(id: ${o.user.user_id})` : ""}
                                        </span>
                                                    </td>
                                                    <td style={{ color: "#1f1fb5" }}>{o.status ?? "—"}</td>
                                                    <td style={{ color: "#1f1fb5" }}>
                                                        {o.total_amount != null ? `${o.total_amount} р.` : "—"}
                                                    </td>
                                                    <td style={{ color: "#1f1fb5" }}>{o.delivery_address ?? "—"}</td>
                                                </tr>
                                            ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {orderMode === "none" && (
                                    <div className="d-flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={() => {
                                                setOrderMode("add");
                                                setOrdCreateError(null);
                                                setOrdNewUserId(CHOOSE);
                                                setOrdNewStatus("");
                                                setOrdNewTotal("");
                                                setOrdNewAddress("");
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                borderColor: "#b27636",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                            }}
                                        >
                                            Добавить заказ
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={orders.length === 0}
                                            onClick={() => {
                                                setOrderMode("edit");
                                                setOrdEditError(null);
                                                setOrdEditId(CHOOSE);
                                                setOrdEditUserId(CHOOSE);
                                                setOrdEditStatus("");
                                                setOrdEditTotal("");
                                                setOrdEditAddress("");
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #b48f5b, #6f4a23)",
                                                borderColor: "#8f6732",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                                opacity: orders.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Изменить заказ
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={orders.length === 0}
                                            onClick={() => {
                                                setOrderMode("delete");
                                                setOrdDeleteError(null);
                                                setOrdDeleteId(CHOOSE);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                borderColor: "#a04a3c",
                                                color: "#2b1204",
                                                fontWeight: 900,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                                opacity: orders.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Удалить заказ
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={fetchOrders}
                                            style={{
                                                background: "linear-gradient(135deg, #555555, #333333)",
                                                borderColor: "#444444",
                                                color: "#f5e1c4",
                                                minWidth: 130,
                                            }}
                                        >
                                            Обновить
                                        </button>
                                    </div>
                                )}

                                {orderMode === "add" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={createOrder}>
                                        <label className="small">Пользователь (user_id):</label>
                                        <select className="form-select form-select-sm" style={inputStyle} value={ordNewUserId} onChange={(e) => setOrdNewUserId(e.target.value)}>
                                            <option value={CHOOSE}>— Выберите пользователя —</option>
                                            {users.map((u) => (
                                                <option key={u.user_id} value={String(u.user_id)}>
                                                    {u.email} (id: {u.user_id})
                                                </option>
                                            ))}
                                        </select>

                                        <label className="small mt-2">Статус (status):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={ordNewStatus} onChange={(e) => setOrdNewStatus(e.target.value)} placeholder="NEW" />

                                        <label className="small mt-2">Сумма (total_amount):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={ordNewTotal} onChange={(e) => setOrdNewTotal(e.target.value)} placeholder="0" />

                                        <label className="small mt-2">Адрес (delivery_address):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={ordNewAddress} onChange={(e) => setOrdNewAddress(e.target.value)} />

                                        {ordCreateError && smallErr(ordCreateError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={ordCreating}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: ordCreating ? 0.7 : 1,
                                                }}
                                            >
                                                {ordCreating ? "Добавляем..." : "Добавить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setOrderMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {orderMode === "edit" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={updateOrder}>
                                        <label className="small">Выберите заказ:</label>
                                        <select className="form-select form-select-sm" style={inputStyle} value={ordEditId} onChange={(e) => selectOrderToEdit(e.target.value)}>
                                            <option value={CHOOSE}>-- Выберите заказ --</option>
                                            {orders.map((o) => (
                                                <option key={o.order_id} value={String(o.order_id)}>
                                                    #{o.order_id} — {o.user?.email ?? "—"} — {o.status ?? "—"}
                                                </option>
                                            ))}
                                        </select>

                                        {ordEditId !== CHOOSE && (
                                            <>
                                                <label className="small mt-2">Пользователь (user_id):</label>
                                                <select className="form-select form-select-sm" style={inputStyle} value={ordEditUserId} onChange={(e) => setOrdEditUserId(e.target.value)}>
                                                    <option value={CHOOSE}>— Выберите пользователя —</option>
                                                    {users.map((u) => (
                                                        <option key={u.user_id} value={String(u.user_id)}>
                                                            {u.email} (id: {u.user_id})
                                                        </option>
                                                    ))}
                                                </select>

                                                <label className="small mt-2">Статус (status):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={ordEditStatus} onChange={(e) => setOrdEditStatus(e.target.value)} />

                                                <label className="small mt-2">Сумма (total_amount):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={ordEditTotal} onChange={(e) => setOrdEditTotal(e.target.value)} />

                                                <label className="small mt-2">Адрес (delivery_address):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={ordEditAddress} onChange={(e) => setOrdEditAddress(e.target.value)} />
                                            </>
                                        )}

                                        {ordEditError && smallErr(ordEditError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={ordEditing}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: ordEditing ? 0.7 : 1,
                                                }}
                                            >
                                                {ordEditing ? "Сохраняем..." : "Изменить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setOrderMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {orderMode === "delete" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={deleteOrder}>
                                        <label className="small">Выберите заказ для удаления:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={ordDeleteId}
                                            onChange={(e) => {
                                                setOrdDeleteId(e.target.value);
                                                setOrdDeleteError(null);
                                            }}
                                        >
                                            <option value={CHOOSE}>-- Выберите заказ --</option>
                                            {orders.map((o) => (
                                                <option key={o.order_id} value={String(o.order_id)}>
                                                    #{o.order_id} — {o.user?.email ?? "—"} — {o.status ?? "—"}
                                                </option>
                                            ))}
                                        </select>

                                        {ordDeleteError && smallErr(ordDeleteError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={ordDeleting}
                                                style={{
                                                    background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                    borderColor: "#a04a3c",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: ordDeleting ? 0.7 : 1,
                                                }}
                                            >
                                                {ordDeleting ? "Удаляем..." : "Удалить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setOrderMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ===================== PRODUCTS PANEL ===================== */}
                    <div className="position-relative shadow-lg" style={panelStyle}>
                        <div className="position-absolute start-50 translate-middle-x" style={{ top: 0 }}>
                            <button
                                type="button"
                                onClick={() => setProductsOpen((p) => !p)}
                                className="border-0 p-0 bg-transparent"
                                aria-expanded={productsOpen}
                            >
                                <div className="px-5 py-2" style={tabStyle}>
                  <span
                      style={{
                          fontSize: "0.95rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.22em",
                          color: "#3b1b07",
                          fontWeight: 700,
                      }}
                  >
                    Товары
                  </span>
                                    <span style={{ marginLeft: 10, fontSize: "0.8rem", color: "#4a240b" }}>
                    {productsOpen ? "▲" : "▼"}
                  </span>
                                </div>
                            </button>
                        </div>

                        {productsOpen && (
                            <div className="px-4 px-md-5 pb-4 pb-md-5 pt-2">
                                {productsLoading && <p className="small text-center mb-3">Загружаем товары...</p>}
                                {productsError && (
                                    <p className="small text-center mb-3" style={{ color: "#ffb3a3" }}>
                                        {productsError}
                                    </p>
                                )}

                                <div className="mb-3" style={sectionBoxStyle}>
                                    <div className="d-flex justify-content-between px-3 py-2" style={sectionHeaderStyle}>
                    <span className="small" style={{ textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6deb8" }}>
                      Таблица товаров
                    </span>
                                        <span className="small" style={{ color: "#f0d6aa", opacity: 0.8 }}>
                      Всего: {products.length}
                    </span>
                                    </div>

                                    <div className="table-responsive">
                                        <table className="table table-sm mb-0 align-middle">
                                            <thead>
                                            <tr style={{ background: "rgba(60,30,12,0.5)" }}>
                                                <th style={{ color: "#1f1fb5", width: "10%" }}>#ID</th>
                                                <th style={{ color: "#1f1fb5" }}>Модель</th>
                                                <th style={{ color: "#1f1fb5", width: "14%" }}>Цена</th>
                                                <th style={{ color: "#1f1fb5", width: "22%" }}>Категория</th>
                                                <th style={{ color: "#1f1fb5", width: "18%" }}>Бренд</th>
                                                <th style={{ color: "#1f1fb5", width: "10%" }}>Активен</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {products.length === 0 && !productsLoading && !productsError && (
                                                <tr>
                                                    <td colSpan={6} style={{ color: "#1f1fb5", textAlign: "center", padding: 12 }}>
                                                        Товаров пока нет.
                                                    </td>
                                                </tr>
                                            )}

                                            {products.map((p) => {
                                                const catLabel =
                                                    p.category?.category_id != null ? categoryLabelById.get(p.category.category_id) ?? `#${p.category.category_id}` : "—";
                                                const brandLabel =
                                                    p.brand?.id_brand != null ? brandById.get(String(p.brand.id_brand))?.name ?? `#${p.brand.id_brand}` : "—";

                                                return (
                                                    <tr key={p.product_id}>
                                                        <td style={{ color: "#1f1fb5" }}>{p.product_id}</td>
                                                        <td style={{ color: "#1f1fb5", fontWeight: 600 }}>{p.model}</td>
                                                        <td style={{ color: "#1f1fb5" }}>{p.price_current} р.</td>
                                                        <td style={{ color: "#1f1fb5" }}>{catLabel}</td>
                                                        <td style={{ color: "#1f1fb5" }}>{brandLabel}</td>
                                                        <td style={{ color: "#1f1fb5" }}>{p.is_active ? "Да" : "Нет"}</td>
                                                    </tr>
                                                );
                                            })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {productMode === "none" && (
                                    <div className="d-flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={() => {
                                                setProductMode("add");
                                                setProdCreateError(null);
                                                setProdNewModel("");
                                                setProdNewPrice("");
                                                setProdNewNewPrice("");
                                                setProdNewQty("");
                                                setProdNewActive(true);
                                                setProdNewCategoryId(CHOOSE);
                                                setProdNewBrandId(CHOOSE);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                borderColor: "#b27636",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                            }}
                                        >
                                            Добавить товар
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={products.length === 0}
                                            onClick={() => {
                                                setProductMode("edit");
                                                setProdEditError(null);
                                                setProdEditId(CHOOSE);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #b48f5b, #6f4a23)",
                                                borderColor: "#8f6732",
                                                color: "#2b1204",
                                                fontWeight: 800,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                                opacity: products.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Изменить товар
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            disabled={products.length === 0}
                                            onClick={() => {
                                                setProductMode("delete");
                                                setProdDeleteError(null);
                                                setProdDeleteId(CHOOSE);
                                            }}
                                            style={{
                                                background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                borderColor: "#a04a3c",
                                                color: "#2b1204",
                                                fontWeight: 900,
                                                textTransform: "uppercase",
                                                minWidth: 240,
                                                opacity: products.length === 0 ? 0.5 : 1,
                                            }}
                                        >
                                            Удалить товар
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-sm"
                                            onClick={fetchProducts}
                                            style={{
                                                background: "linear-gradient(135deg, #555555, #333333)",
                                                borderColor: "#444444",
                                                color: "#f5e1c4",
                                                minWidth: 130,
                                            }}
                                        >
                                            Обновить
                                        </button>
                                    </div>
                                )}

                                {productMode === "add" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={createProduct}>
                                        <label className="small">Модель (model):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={prodNewModel} onChange={(e) => setProdNewModel(e.target.value)} />

                                        <label className="small mt-2">Цена (price_current):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={prodNewPrice} onChange={(e) => setProdNewPrice(e.target.value)} />

                                        <label className="small mt-2">Новая/старая цена (new_price, необязательно):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={prodNewNewPrice} onChange={(e) => setProdNewNewPrice(e.target.value)} />

                                        <label className="small mt-2">Количество (stock_quantity, необязательно):</label>
                                        <input className="form-control form-control-sm" style={inputStyle} value={prodNewQty} onChange={(e) => setProdNewQty(e.target.value)} />

                                        <label className="small mt-2">Категория:</label>
                                        <select className="form-select form-select-sm" style={inputStyle} value={prodNewCategoryId} onChange={(e) => setProdNewCategoryId(e.target.value)}>
                                            <option value={CHOOSE}>— Выберите категорию —</option>
                                            {categoryOptions.map((o) => (
                                                <option key={o.id} value={String(o.id)}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>

                                        <label className="small mt-2">Бренд:</label>
                                        <select className="form-select form-select-sm" style={inputStyle} value={prodNewBrandId} onChange={(e) => setProdNewBrandId(e.target.value)}>
                                            <option value={CHOOSE}>— Выберите бренд —</option>
                                            {brands.map((b) => (
                                                <option key={b.id_brand} value={String(b.id_brand)}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>

                                        <div className="form-check mt-2">
                                            <input className="form-check-input" type="checkbox" checked={prodNewActive} onChange={(e) => setProdNewActive(e.target.checked)} id="prodNewActive" />
                                            <label className="form-check-label small" htmlFor="prodNewActive" style={{ color: "#f8e3c1" }}>
                                                Активен
                                            </label>
                                        </div>

                                        {prodCreateError && smallErr(prodCreateError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={prodCreating}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: prodCreating ? 0.7 : 1,
                                                }}
                                            >
                                                {prodCreating ? "Добавляем..." : "Добавить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setProductMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {productMode === "edit" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={updateProduct}>
                                        <label className="small">Выберите товар:</label>
                                        <select className="form-select form-select-sm" style={inputStyle} value={prodEditId} onChange={(e) => selectProductToEdit(e.target.value)}>
                                            <option value={CHOOSE}>-- Выберите товар --</option>
                                            {products.map((p) => (
                                                <option key={p.product_id} value={String(p.product_id)}>
                                                    {p.model} (id: {p.product_id})
                                                </option>
                                            ))}
                                        </select>

                                        {prodEditId !== CHOOSE && (
                                            <>
                                                <label className="small mt-2">Модель (model):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={prodEditModel} onChange={(e) => setProdEditModel(e.target.value)} />

                                                <label className="small mt-2">Цена (price_current):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={prodEditPrice} onChange={(e) => setProdEditPrice(e.target.value)} />

                                                <label className="small mt-2">Новая/старая цена (new_price):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={prodEditNewPrice} onChange={(e) => setProdEditNewPrice(e.target.value)} />

                                                <label className="small mt-2">Количество (stock_quantity):</label>
                                                <input className="form-control form-control-sm" style={inputStyle} value={prodEditQty} onChange={(e) => setProdEditQty(e.target.value)} />

                                                <label className="small mt-2">Категория:</label>
                                                <select className="form-select form-select-sm" style={inputStyle} value={prodEditCategoryId} onChange={(e) => setProdEditCategoryId(e.target.value)}>
                                                    <option value={CHOOSE}>— Не выбрано —</option>
                                                    {categoryOptions.map((o) => (
                                                        <option key={o.id} value={String(o.id)}>
                                                            {o.label}
                                                        </option>
                                                    ))}
                                                </select>

                                                <label className="small mt-2">Бренд:</label>
                                                <select className="form-select form-select-sm" style={inputStyle} value={prodEditBrandId} onChange={(e) => setProdEditBrandId(e.target.value)}>
                                                    <option value={CHOOSE}>— Не выбрано —</option>
                                                    {brands.map((b) => (
                                                        <option key={b.id_brand} value={String(b.id_brand)}>
                                                            {b.name}
                                                        </option>
                                                    ))}
                                                </select>

                                                <div className="form-check mt-2">
                                                    <input className="form-check-input" type="checkbox" checked={prodEditActive} onChange={(e) => setProdEditActive(e.target.checked)} id="prodEditActive" />
                                                    <label className="form-check-label small" htmlFor="prodEditActive" style={{ color: "#f8e3c1" }}>
                                                        Активен
                                                    </label>
                                                </div>
                                            </>
                                        )}

                                        {prodEditError && smallErr(prodEditError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={prodEditing}
                                                style={{
                                                    background: "linear-gradient(135deg, #d8a252, #8e5525)",
                                                    borderColor: "#b27636",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: prodEditing ? 0.7 : 1,
                                                }}
                                            >
                                                {prodEditing ? "Сохраняем..." : "Изменить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setProductMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {productMode === "delete" && (
                                    <form className="mt-3 d-flex flex-column gap-2" onSubmit={deleteProduct}>
                                        <label className="small">Выберите товар для удаления:</label>
                                        <select
                                            className="form-select form-select-sm"
                                            style={inputStyle}
                                            value={prodDeleteId}
                                            onChange={(e) => {
                                                setProdDeleteId(e.target.value);
                                                setProdDeleteError(null);
                                            }}
                                        >
                                            <option value={CHOOSE}>-- Выберите товар --</option>
                                            {products.map((p) => (
                                                <option key={p.product_id} value={String(p.product_id)}>
                                                    {p.model} (id: {p.product_id})
                                                </option>
                                            ))}
                                        </select>

                                        {prodDeleteError && smallErr(prodDeleteError)}

                                        <div className="d-flex justify-content-end gap-2 mt-2">
                                            <button
                                                type="submit"
                                                className="btn btn-sm"
                                                disabled={prodDeleting}
                                                style={{
                                                    background: "linear-gradient(135deg, #d46a5a, #7a2f22)",
                                                    borderColor: "#a04a3c",
                                                    color: "#2b1204",
                                                    fontWeight: 900,
                                                    textTransform: "uppercase",
                                                    minWidth: 170,
                                                    opacity: prodDeleting ? 0.7 : 1,
                                                }}
                                            >
                                                {prodDeleting ? "Удаляем..." : "Удалить"}
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm"
                                                onClick={() => setProductMode("none")}
                                                style={{
                                                    background: "linear-gradient(135deg, #555555, #333333)",
                                                    borderColor: "#444444",
                                                    color: "#f5e1c4",
                                                    minWidth: 110,
                                                }}
                                            >
                                                Отмена
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}
