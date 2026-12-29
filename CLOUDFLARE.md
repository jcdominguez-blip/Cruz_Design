# Mudanza de cruzestudio.com.ar a Cloudflare (Workers)

Objetivo: dejar de pagar el hosting de Donweb (vence el **18/02/2027**) y publicar
la web gratis en Cloudflare, que permite uso comercial.
El dominio se sigue renovando (vence el **21/01/2027**).

La mudanza va en dos tiempos: primero se prueba todo en una URL de Cloudflare
(`cruzestudio.<cuenta>.workers.dev`) **sin tocar el dominio**; recién cuando está aprobada se
cambia el DNS.

## Qué hay en el repositorio para esto

| Archivo | Para qué |
|---|---|
| `_redirects` | URLs limpias (`/trenescargas` → `pages/trenescargas.html`) y redirecciones 301 de las URLs viejas. Reemplaza al `.htaccess`. |
| `_headers` | Caché y cabeceras de seguridad. Reemplaza al `.htaccess`. |
| `404.html` | Página de error. Sin ella, Cloudflare mostraría la home en cualquier URL inexistente. |
| `functions/suscribir.php.js` | Reemplaza al `suscribir.php` de Donweb (newsletter de EnvíaloSimple), en la misma URL. |
| `wrangler.jsonc` | Configuración del Worker: publica `dist/` como archivos estáticos y usa `404.html` para lo inexistente. |
| `scripts/build-cloudflare.sh` | Arma `dist/` solo con los archivos públicos (deja afuera scripts, configs, etc.). |

El `.htaccess` queda en el repo mientras la web siga en Donweb; Cloudflare lo ignora.

## Etapa A — Probar en una URL de Cloudflare (sin tocar el dominio)

Se publica como **Worker con archivos estáticos** (lo que Cloudflare recomienda hoy en lugar
de Pages): gratis, uso comercial, sin límite de visitas porque no corre código de servidor.
La configuración está en `wrangler.jsonc`. El newsletter no se usa, así que
`functions/suscribir.php.js` queda sin efecto (Workers no lo ejecuta).

1. Cuenta de Cloudflare del estudio (estudiocruzdesign@gmail.com) — creada.
2. Subir esta rama a GitHub (`git push`).
3. En Cloudflare: **Workers & Pages → Create → Import a repository** → GitHub → `Cruz_Design`.
   - Project name: `cruzestudio` (tiene que coincidir con `name` en `wrangler.jsonc`).
   - Production branch: `propuesta-mejoras-2026` (la que coincide con la web en línea).
   - Build command: `bash scripts/build-cloudflare.sh`
   - Deploy command: `npx wrangler deploy` · Preview command: `npx wrangler preview`
   - Enable Preview builds: activado.
4. Revisar la web en `https://cruzestudio.<cuenta>.workers.dev`:
   - Navegar home, trabajos, cada caso, consulta, contacto, /2026/ y ES/EN.
   - Probar una URL que no existe → debe mostrar la página 404.

A partir de acá cada `git push` publica solo, y cada rama tiene su propia URL de vista previa.

## Estado: mudanza hecha el 29/12/2026

`www.cruzestudio.com.ar` sale de Cloudflare con el diseño 2027. **Todo push a `propuesta-mejoras-2026`
se publica en la web en línea.** Las etapas B y C quedan como registro de lo que se hizo.
Pendiente: confirmar en NIC.ar la renovación del dominio, backup del hosting, probar un formulario,
reenviar el sitemap en Search Console y la etapa D.

## Situación del dominio (relevada el 29/12/2026, antes de la mudanza)

- **Titular en NIC.ar: DATTATEC.COM S.R.L. (Donweb)**, no el estudio. Por eso la renovación
  (vence el **21/01/2027**) y el cambio de servidores DNS se hacen desde el panel de Donweb,
  no desde nic.ar. Conviene pedirle a Donweb el pase de titularidad al CUIT del estudio.
- Servidores DNS actuales: `ns1.donweb.com` y `ns2.donweb.com`. Sin DNSSEC.
- Correo: el estudio usa Gmail; los registros de mail de Donweb se copian igual, por las dudas.
- Formularios: van por servicios externos (Formspree / FormSubmit), no dependen del hosting.
- Los 17 registros DNS están en `cloudflare-dns.zone`, comparados con la zona completa del panel de Donweb
  (`esdkim._domainkey` no lo detecta la importación automática de Cloudflare: se agrega a mano).

## Etapa B — Preparación (la web sigue en Donweb, nadie nota nada)

- [ ] **Renovar el dominio** en Donweb antes del 21/01.
- [ ] **Backup del hosting** (FTP o panel de Donweb), incluido `suscribir.php`.
- [x] **Cloudflare → Add a domain** → `cruzestudio.com.ar` → plan **Free**. Un dominio Free
      pendiente se borra solo a los 28 días si no se completa el paso de Donweb.
- [x] **Registros DNS** = los de `cloudflare-dns.zone`, **todos con la nube gris (DNS only)**.
- [x] **Rutas del Worker** `cruzestudio`: `www.cruzestudio.com.ar/*` y `cruzestudio.com.ar/*`.
      Con la nube gris no hacen nada: quedan armadas esperando.
- [x] **Redirect Rule** `cruzestudio.com.ar` → `https://www.cruzestudio.com.ar` (301, conserva
      ruta y query) y **Always Use HTTPS** activado.
- [x] **Donweb → dominio → servidores DNS**: reemplazar los dos de Donweb por los dos que asigna
      Cloudflare. Recién acá se toca el dominio; como los registros son iguales, la web se sigue
      viendo desde Donweb. Tarda hasta 24 h.
- [x] Zona **Active** y certificado (Universal SSL) **Active** en Cloudflare.

## Etapa C — El click

Cloudflare → DNS → pasar a **nube naranja (Proxied)** `cruzestudio.com.ar` (A y AAAA) y `www`.
La web pasa a salir de Cloudflare en unos 5 minutos, sin esperar propagación.

- **Volver atrás:** las mismas nubes a gris. Vuelve a Donweb mientras el hosting siga pago.
- `mail`, `mx1`, `ftp`, `autodiscover` y `autoconfig` quedan **siempre** en gris.
- Sale lo que esté publicado en el Worker (rama `propuesta-mejoras-2026`). El diseño 2027 se
  publica aparte, antes o después del click.
- Después: verificar `cruzestudio.com.ar/trabajos` → `https://www.cruzestudio.com.ar/trabajos`,
  enviar un formulario de prueba y reenviar el sitemap en Search Console.

## Etapa D — Dar de baja Donweb

Con la web andando unos días en Cloudflare y el correo verificado: **no renovar** el
"Web Hosting Plan Emprendedor" (18/02) ni la "Seguridad Premium" (el SSL lo da Cloudflare gratis).

## Probar localmente

```bash
bash scripts/build-cloudflare.sh
npx wrangler@4 dev --port 8787
```

Para probar el newsletter en local, crear un archivo `.dev.vars` (está en `.gitignore`,
nunca se sube) con `ENVIALOSIMPLE_API_KEY=...` y `ENVIALOSIMPLE_LIST_ID=...`.

## Límites del plan gratuito (holgados para este sitio)

- Archivos de hasta 25 MB cada uno (el más pesado hoy, `video/videoStudio.mp4`, pesa 20 MB).
- Hasta 20.000 archivos por publicación (hoy son ~340).
- 500 publicaciones por mes.
- Funciones: 100.000 pedidos por día.
