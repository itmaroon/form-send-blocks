/** Optional server-directed completion, restricted to the current origin. */
export function registrationRedirect(response: unknown, currentHref: string): string | null {
    if (!response || typeof response !== 'object') return null;
    const result = response as { success?: boolean; data?: { redirect_url?: unknown } };
    if (!result.success || typeof result.data?.redirect_url !== 'string') return null;
    try {
        const current = new URL(currentHref);
        const target = new URL(result.data.redirect_url, current);
        return target.origin === current.origin && ['https:', 'http:'].includes(target.protocol) ? target.href : null;
    } catch { return null; }
}
