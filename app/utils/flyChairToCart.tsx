export function flyChairToCart(sourceEl: HTMLElement) {
    if (typeof window === "undefined") return;

    const getCartRect = (window as any).__getCartRect as
        | (() => DOMRect | undefined)
        | undefined;

    const cartRect = getCartRect?.();
    if (!cartRect) return;

    const sourceRect = sourceEl.getBoundingClientRect();

    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = cartRect.left + cartRect.width / 2;
    const endY = cartRect.top + cartRect.height / 2;

    const emoji = document.createElement("div");
    emoji.textContent = "🪑";
    emoji.style.position = "fixed";
    emoji.style.left = `${startX}px`;
    emoji.style.top = `${startY}px`;
    emoji.style.transform = "translate(0, 0) scale(1)";
    emoji.style.transition = "transform 0.6s ease-out, opacity 0.6s ease-out";
    emoji.style.zIndex = "9999";
    emoji.style.pointerEvents = "none";

    document.body.appendChild(emoji);

    const translateX = endX - startX;
    const translateY = endY - startY;

    requestAnimationFrame(() => {
        emoji.style.transform = `translate(${translateX}px, ${translateY}px) scale(0.3)`;
        emoji.style.opacity = "0";
    });

    setTimeout(() => {
        emoji.remove();
    }, 650);
}