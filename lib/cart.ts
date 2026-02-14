// src/lib/cart.ts
export type CartLine = {
    id: number;
    name: string;
    price: number;
};

const KEY = "rolmark_cart_v1";

type CartState = {
    items: CartLine[];
    quantities: Record<number, number>;
};

function safeParse(json: string | null): CartState | null {
    if (!json) return null;
    try {
        return JSON.parse(json) as CartState;
    } catch {
        return null;
    }
}

function emitChange() {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new Event("cart:change"));
}

export function getCart(): CartState {
    if (typeof window === "undefined") return { items: [], quantities: {} };

    const raw = safeParse(localStorage.getItem(KEY));
    if (!raw) return { items: [], quantities: {} };

    return {
        items: Array.isArray(raw.items) ? raw.items : [],
        quantities: raw.quantities && typeof raw.quantities === "object" ? raw.quantities : {},
    };
}

function saveCart(next: CartState) {
    localStorage.setItem(KEY, JSON.stringify(next));
    emitChange();
}

export function addToCart(line: CartLine, qty: number = 1) {
    const cart = getCart();

    const exists = cart.items.find((x) => x.id === line.id);
    const nextItems = exists
        ? cart.items.map((x) => (x.id === line.id ? { ...x, ...line } : x))
        : [...cart.items, line];

    const prevQty = cart.quantities[line.id] ?? 0;
    const nextQty = Math.max(1, prevQty + qty);

    saveCart({ items: nextItems, quantities: { ...cart.quantities, [line.id]: nextQty } });
}

export function removeFromCart(id: number) {
    const cart = getCart();
    const nextItems = cart.items.filter((x) => x.id !== id);
    const { [id]: _, ...rest } = cart.quantities;
    saveCart({ items: nextItems, quantities: rest });
}

export function incQty(id: number, delta: number) {
    const cart = getCart();
    if (!cart.items.some((x) => x.id === id)) return;

    const prev = cart.quantities[id] ?? 1;
    const next = Math.max(1, prev + delta);
    saveCart({ ...cart, quantities: { ...cart.quantities, [id]: next } });
}

export function clearCart() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(KEY);
    emitChange();
}
