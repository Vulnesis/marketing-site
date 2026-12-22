/**
 * A JSON `Response` for fetch stubs in tests: body first, then status
 * (default 200), then any extra headers. Every suite builds its stubbed
 * responses with this one helper, so the argument order cannot differ
 * between files.
 */
export const jsonResponse = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })
