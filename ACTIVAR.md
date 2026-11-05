# Activar cuentas, panel y pagos

Todo el código está hecho. Esto es lo que falta configurar, en orden. Donde dice **Claude**, lo hace Claude en una sesión;
donde dice **Vos** o **Agus**, hay que hacerlo con la cuenta propia (contraseñas y claves secretas nunca pasan por el chat).

## 1. Supabase (cuentas, panel, pedidos)

1. **Vos** · supabase.com → registrarte con GitHub → *New project*: nombre `agus-martin-academy`, región **São Paulo**.
   Inventá la contraseña de la base y guardala.
2. **Vos** · *Project Settings → API*: pasale a Claude la **Project URL** y la clave **anon public** (son públicas).
3. **Claude** · carga esas dos claves en `render.yaml` y sube: Render vuelve a publicar con las cuentas activas.
4. **Claude** (con tu sesión de Supabase abierta en el navegador de la app) · *SQL Editor*: corre en orden
   `supabase/migrations/0001_alumnos_sesiones.sql`, `0002_panel_admin.sql`, `0003_pagos_pedidos.sql` y `0004_progreso.sql`.
5. **Claude** · *Authentication → URL Configuration*: Site URL = la URL de la web; Redirect URLs = `<url>/ingresar/` y `<url>/nueva-clave/`.
6. **Vos** · creás tu cuenta en la web (`/crear-cuenta/`) y confirmás el mail. **Claude** te da permiso de admin:
   `insert into admins (user_id) select id from auth.users where email = 'tu@mail.com';` (y lo mismo para Agus).
7. Entrás a `/admin/` → pestaña **Precios** → cargás el precio del curso y de los productos.

## 2. Mercado Pago (cobrar)

1. **Agus** · mercadopago.com.ar/developers → *Tus integraciones* → *Crear aplicación* (tipo "Pagos online", producto "Checkout Pro").
2. **Agus** · en la aplicación → *Credenciales de producción* → copia el **Access Token** (empieza con `APP_USR-`). Es secreto.
3. **Agus o vos** · Supabase → *Edge Functions → Secrets* → agregar:
   - `MP_ACCESS_TOKEN` = el Access Token
   - `SITE_URL` = `https://agus-martin-academy.onrender.com` (o el dominio cuando esté)
4. **Claude** · publica las dos funciones (`crear-pago` y `webhook-mp`). Necesita que inicies sesión una vez en la
   terminal con `npx supabase login` (abre el navegador; no hay que pasarle nada a Claude).
5. **Agus** · en la aplicación de MP → *Webhooks* → URL de producción:
   `https://<tu-proyecto>.supabase.co/functions/v1/webhook-mp`, evento **Pagos**. MP muestra una **clave secreta**:
   cargarla en Supabase como `MP_WEBHOOK_SECRET` (así nadie puede mandar avisos falsos).
6. **Prueba** · comprar el curso con una cuenta nueva y un pago real chico (o bajar el precio a $100 un rato desde el panel),
   ver que aparezca en **Mi curso** y en **Panel → Pedidos**, y reembolsarlo desde MP: el acceso se quita solo.

## 3. Videos de las clases

**Agus** sube cada clase a YouTube como **Oculto** (no "Privado") y pasa los links. **Claude** los carga en `lib/lessons.ts`.

## 4. Dominio y mails (al final)

- **Agus** registra `agusmartinacademy.com.ar` en nic.ar. **Claude** guía la conexión con Render y actualiza `site.url`,
  `SITE_URL` y las URLs de Supabase.
- **Vos** creás la cuenta de Resend y verificás el dominio. **Claude** la conecta en Supabase (*Authentication → SMTP*)
  y pasa los mails al español.

## Qué hace cada pieza

| Pieza | Dónde | Qué hace |
| --- | --- | --- |
| Precios | tabla `catalog` | Única fuente: la web los muestra y el cobro los usa. Se editan en Panel → Precios. |
| Pedidos | tabla `orders` | Uno por cada intento de pago (curso o tienda), con estado y entrega. |
| `crear-pago` | función | Con la sesión del alumno, arma el pedido con los precios de la base y devuelve el link de MP. |
| `webhook-mp` | función | MP avisa cada cambio de pago: aprobado = acceso al curso; reembolso = se quita. |
| Arrepentimientos | tabla `revocations` | Lo que llega por el botón; se resuelve en Panel → Arrepentimientos. |
