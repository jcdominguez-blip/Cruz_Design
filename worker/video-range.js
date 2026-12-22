/* Entrega /video/* por tramos (HTTP Range → 206). Safari (iPhone y Mac) no
   reproduce videos si el servidor no los soporta, y los archivos estáticos de
   Cloudflare Workers responden siempre el archivo entero.
   El resto del sitio NO pasa por acá: se sirve directo como archivo estático. */
export default {
    async fetch(request, env) {
        const range = request.headers.get('Range');
        const headers = new Headers(request.headers);
        headers.delete('Range');
        const res = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers }));
        if (res.status !== 200) {
            // Un "no existe" nunca se guarda en caché (puede ser un deploy en curso).
            const miss = new Response(res.body, res);
            if (res.status === 404) miss.headers.set('Cache-Control', 'no-store');
            return miss;
        }

        const out = new Headers(res.headers);
        out.set('Accept-Ranges', 'bytes');
        out.set('Cache-Control', 'public, max-age=31536000, immutable');
        out.set('X-Content-Type-Options', 'nosniff');

        const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
        if (request.method !== 'GET' || !m || (!m[1] && !m[2])) {
            return new Response(res.body, { status: 200, headers: out });
        }
        const data = await res.arrayBuffer();
        const size = data.byteLength;
        const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
        const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
        if (start >= size || start > end) {
            return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
        }
        out.set('Content-Range', `bytes ${start}-${end}/${size}`);
        out.set('Content-Length', String(end - start + 1));
        return new Response(new Uint8Array(data, start, end - start + 1), { status: 206, headers: out });
    },
};
