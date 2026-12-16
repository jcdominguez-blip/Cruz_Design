/* ============================================================================
   /suscribir.php — reemplazo en Cloudflare Pages del suscribir.php de Donweb.
   Mantiene la misma URL para que java/consulta.js no cambie.

   Recibe  POST {"email": "..."}  y suscribe el contacto a la lista del
   newsletter en EnvíaloSimple (API v1, https://envialosimple.com/api):
     1) POST /v1/contacts/create      → crea el contacto (o ya existe)
     2) POST /v1/contacts/getall      → si ya existía, busca su id por email
     3) POST /v1/contacts/suscribe    → lo agrega a la lista

   Variables en Cloudflare (Settings → Variables and Secrets), NUNCA en el repo:
     ENVIALOSIMPLE_API_KEY   (secreto) Configuración → Clave Api en EnvíaloSimple
     ENVIALOSIMPLE_LIST_ID   id numérico de la lista del newsletter
   ============================================================================ */

const API = 'https://api.esmsv.com/v1';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Solo aceptamos pedidos que vengan del propio sitio (o de pruebas locales).
function originAllowed(request) {
    const origin = request.headers.get('Origin');
    if (!origin) return true; // algunos navegadores no lo mandan en same-origin
    try {
        const host = new URL(origin).hostname;
        return host === 'cruzestudio.com.ar' || host.endsWith('.cruzestudio.com.ar')
            || host.endsWith('.pages.dev') || host === 'localhost' || host === '127.0.0.1';
    } catch (_) { return false; }
}

function json(body, status) {
    return new Response(JSON.stringify(body), {
        status: status || 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
    });
}

async function es(env, path, fields) {
    const body = new URLSearchParams();
    for (const [k, v] of fields) body.append(k, v);
    const res = await fetch(API + path, {
        method: 'POST',
        headers: { 'Authorization': env.ENVIALOSIMPLE_API_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
        body
    });
    let data = null;
    try { data = await res.json(); } catch (_) {}
    return { status: res.status, data: data || {} };
}

// Busca el id de un contacto existente; la respuesta de getall puede venir
// como lista directa o anidada, así que se recorre con cuidado.
function findId(data, email) {
    const seen = [];
    (function walk(x) {
        if (!x || typeof x !== 'object') return;
        if (Array.isArray(x)) { x.forEach(walk); return; }
        if (typeof x.email === 'string' && x.id != null) seen.push(x);
        Object.values(x).forEach(walk);
    })(data);
    const hit = seen.find(c => c.email.toLowerCase() === email);
    return hit ? hit.id : null;
}

export async function onRequestPost({ request, env }) {
    if (!originAllowed(request)) return json({ ok: false, error: 'origin' }, 403);
    if (!env.ENVIALOSIMPLE_API_KEY || !env.ENVIALOSIMPLE_LIST_ID) {
        return json({ ok: false, error: 'not_configured' }, 503);
    }

    let email = '';
    try {
        const ct = request.headers.get('Content-Type') || '';
        if (ct.includes('application/json')) email = String((await request.json()).email || '');
        else email = String((await request.formData()).get('email') || '');
    } catch (_) {}
    email = email.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 254) return json({ ok: false, error: 'invalid_email' }, 422);

    try {
        // 1) Crear el contacto
        const created = await es(env, '/contacts/create', [['email', email]]);
        let id = created.data && created.data.data ? created.data.data.id : null;

        // 2) Si ya existía, buscar su id
        if (!id) {
            const found = await es(env, '/contacts/getall', [['email', email], ['limit', '20']]);
            id = findId(found.data, email);
        }
        if (!id) return json({ ok: false, error: 'contact_not_found' }, 502);

        // 3) Suscribirlo a la lista
        const sub = await es(env, '/contacts/suscribe', [['contactsIds[]', String(id)], ['listId', String(env.ENVIALOSIMPLE_LIST_ID)]]);
        const ok = sub.status === 200 && sub.data.status === 'ok';
        return json({ ok, code: sub.data.code || null }, ok ? 200 : 502);
    } catch (_) {
        return json({ ok: false, error: 'upstream' }, 502);
    }
}

export function onRequest() {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
}
