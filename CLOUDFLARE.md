# Mudanza de cruzestudio.com.ar a Cloudflare Pages

Objetivo: dejar de pagar el hosting de Donweb (vence el **18/02/2027**) y publicar
la web gratis en Cloudflare Pages, que permite uso comercial.
El dominio se sigue renovando (vence el **21/01/2027**).

La mudanza va en dos tiempos: primero se prueba todo en una URL de Cloudflare
(`algo.pages.dev`) **sin tocar el dominio**; recién cuando está aprobada se
cambia el DNS.

## Qué hay en el repositorio para esto

| Archivo | Para qué |
|---|---|
| `_redirects` | URLs limpias (`/trenescargas` → `pages/trenescargas.html`) y redirecciones 301 de las URLs viejas. Reemplaza al `.htaccess`. |
| `_headers` | Caché y cabeceras de seguridad. Reemplaza al `.htaccess`. |
| `404.html` | Página de error. Sin ella, Cloudflare mostraría la home en cualquier URL inexistente. |
| `functions/suscribir.php.js` | Reemplaza al `suscribir.php` de Donweb (newsletter de EnvíaloSimple), en la misma URL. |
| `scripts/build-cloudflare.sh` | Arma `dist/` solo con los archivos públicos (deja afuera scripts, configs, etc.). |

El `.htaccess` queda en el repo mientras la web siga en Donweb; Cloudflare lo ignora.

## Etapa A — Probar en una URL de Cloudflare (sin tocar el dominio)

1. Crear una cuenta gratuita en https://dash.cloudflare.com/sign-up con un mail del estudio.
2. Subir esta rama a GitHub (`git push`).
3. En Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** → elegir el repo `Cruz_Design`.
   - Production branch: la rama que se publica (hoy `propuesta-mejoras-2026`, o `main` si se unifica).
   - Framework preset: **None**
   - Build command: `bash scripts/build-cloudflare.sh`
   - Build output directory: `dist`
4. En el proyecto → **Settings → Variables and Secrets** (entorno Production):
   - `ENVIALOSIMPLE_API_KEY` → tipo **Secret**. Se copia del `suscribir.php` de Donweb o se genera
     una nueva en EnvíaloSimple → Configuración → Clave Api (las claves de la API vieja no sirven).
   - `ENVIALOSIMPLE_LIST_ID` → el id numérico de la lista del newsletter (está en el mismo `suscribir.php`).
   - Volver a publicar (Deployments → Retry) para que tome las variables.
5. Revisar la web en `https://<proyecto>.pages.dev`:
   - Navegar home, trabajos, cada caso, consulta, contacto, /2026/ y ES/EN.
   - Enviar una consulta de prueba **con el newsletter tildado** y confirmar que el mail
     aparece en la lista de EnvíaloSimple.
   - Probar una URL que no existe → debe mostrar la página 404.

A partir de acá cada `git push` publica solo, y cada rama tiene su propia URL de vista previa.

## Etapa B — Antes de cambiar el dominio

- [ ] **Backup completo del hosting** por FTP o desde el panel de Donweb (incluye `suscribir.php`).
- [ ] **Correo**: revisar en Donweb si hay casillas `@cruzestudio.com.ar`. Si las hay, configurar
      Cloudflare Email Routing (gratis) para reenviarlas a Gmail antes del cambio.
- [ ] Anotar **todos los registros DNS** actuales en Donweb (A, CNAME, MX, TXT de Google, etc.).
- [ ] Renovar el dominio (vence el 21/01). Conviene ver en nic.ar quién es el titular y si sale
      más barato renovar ahí directo.

## Etapa C — Cambiar el dominio (el día del cambio)

1. Cloudflare → **Add a domain** → `cruzestudio.com.ar` → plan **Free**. Revisar que se hayan
   importado los registros DNS anotados (sobre todo MX y TXT).
2. En **nic.ar** (con clave fiscal del titular) → el dominio → **Delegaciones**: reemplazar los
   servidores de Donweb por los dos que indica Cloudflare. Puede tardar unas horas en propagarse.
3. En el proyecto de Pages → **Custom domains**: agregar `www.cruzestudio.com.ar` y `cruzestudio.com.ar`.
4. Canónico `https://www.`:
   - SSL/TLS → Edge Certificates → **Always Use HTTPS**: activado.
   - Rules → **Redirect Rules** → plantilla "Redirect from root to www" (301), conservando la ruta y la query.
5. Verificar: `cruzestudio.com.ar/trabajos` → redirige a `https://www.cruzestudio.com.ar/trabajos`.
6. Google Search Console: enviar de nuevo `https://www.cruzestudio.com.ar/sitemap.xml`.

## Etapa D — Dar de baja Donweb

Con la web andando unos días en Cloudflare y el correo verificado: **no renovar** el
"Web Hosting Plan Emprendedor" (18/02) ni la "Seguridad Premium" (el SSL lo da Cloudflare gratis).

## Probar localmente

```bash
bash scripts/build-cloudflare.sh
npx wrangler@3 pages dev dist --port 8788
```

Para probar el newsletter en local, crear un archivo `.dev.vars` (está en `.gitignore`,
nunca se sube) con `ENVIALOSIMPLE_API_KEY=...` y `ENVIALOSIMPLE_LIST_ID=...`.

## Límites del plan gratuito (holgados para este sitio)

- Archivos de hasta 25 MB cada uno (el más pesado hoy, `video/videoStudio.mp4`, pesa 20 MB).
- Hasta 20.000 archivos por publicación (hoy son ~340).
- 500 publicaciones por mes.
- Funciones: 100.000 pedidos por día.
