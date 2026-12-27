export function imageSrc(raw: string | null | undefined): string {
    if (!raw) return ""
    if (raw.startsWith("data:")) return raw
    const base64 = raw.replace(/\s+/g, "")
    return `data:${detectImageMime(base64)};base64,${base64}`
}

export function looksLikeImage(raw: string | null | undefined): boolean {
    if (!raw) return false
    const text = raw.trim()
    if (text.startsWith("data:image/")) return true
    return (
        text.startsWith("/9j/") ||
        text.startsWith("iVBORw0KGgo") ||
        text.startsWith("R0lGOD") ||
        text.startsWith("UklGR") ||
        text.startsWith("Qk0") ||
        text.startsWith("PHN2Zy") ||
        text.startsWith("PD94bWw") ||
        text.startsWith("PHN2Zz")
    )
}

function detectImageMime(base64: string): string {
    if (base64.startsWith("/9j/")) return "image/jpeg"
    if (base64.startsWith("iVBORw0KGgo")) return "image/png"
    if (base64.startsWith("R0lGOD")) return "image/gif"
    if (base64.startsWith("UklGR")) return "image/webp"
    if (base64.startsWith("Qk0")) return "image/bmp"
    if (
        base64.startsWith("PHN2Zy") ||
        base64.startsWith("PD94bWw") ||
        base64.startsWith("PHN2Zz")
    ) {
        return "image/svg+xml"
    }
    return "image/jpeg"
}
