# Roadmap y Plan de Mejoras — Mujeres del Tango

Documento de referencia sincronizado en el repositorio para trabajar desde cualquier PC.

---

## 🎯 Próximo Hito: Dominio Propio + Registro con Verificación de Email (Anti-Spam)

**Estado:** En espera de la compra del dominio propio (ej. `mujeresdeltango.com.ar` o `.com`).

### Paso 1 — Conectar el Dominio Propio a Vercel
1. Comprar el dominio:
   - `.com.ar` en **NIC Argentina**
   - `.com` en **Cloudflare Registrar / Namecheap / Porkbun / DonWeb**
2. En **Vercel** → proyecto `mujeres-del-tango` → **Settings → Domains** → agregar el dominio principal y `www`.
3. Configurar los registros DNS (`A` y `CNAME`, o Nameservers de Vercel) donde se compró el dominio.
4. Esperar la activación automática del certificado SSL (`https://`).
5. Actualizar en Vercel la variable de entorno `NEXT_PUBLIC_SITE_URL` con el nuevo dominio (para que los links enviados por WhatsApp usen la dirección oficial).
6. Opcional: actualizar la URL en `.github/workflows/keep-alive.yml`.

---

### Paso 2 — Configurar Email Transaccional Anti-Spam (**Resend** o **Brevo**)
> El SMTP por defecto de Supabase es solo para desarrollo (límite de ~2-4 emails/hora y alta probabilidad de caer en Spam).

1. Crear cuenta gratuita en **Resend** (hasta 3.000 emails/mes) o **Brevo** (hasta 300 emails/día).
2. Agregar el dominio propio en el panel del proveedor elegido.
3. Cargar en el panel DNS los 3 registros de autenticación que entrega el proveedor:
   - **SPF** (autoriza al servidor a enviar en nombre del dominio)
   - **DKIM** (firma criptográfica del remitente)
   - **DMARC** (política de confianza para Gmail / Outlook / Yahoo)
4. Configurar **Custom SMTP** en **Supabase → Project Settings → Auth → SMTP Settings** usando remitente propio (ej. `no-reply@mujeresdeltango.com.ar`).

---

### Paso 3 — Flujo de Registro y Verificación en la Tienda
1. **Verificación con código de 6 dígitos (OTP) por Email:**
   - En lugar de enlaces largos (que en celular a veces abren otro navegador y disparan filtros de spam), enviar un correo limpio y sobrio con un código numérico de 6 dígitos.
   - Mantener texto claro, diseño minimalista y sin palabras promocionales que activen filtros de spam.
2. **Opción complementaria recomendada: "Continuar con Google" (Google OAuth):**
   - Configurar OAuth de Google en Supabase Auth.
   - Permite acceso y creación de cuenta en **1 clic**, con email 100% verificado por Google y cero emails enviados.
   - Puede convivir con el registro por email + código OTP y el alta asistida desde `/admin`.

---

## 💡 Otras Mejoras Pendientes a Futuro

- **Guía de talles con medidas en cm:** Botón interactivo *"Ver medidas de talles"* en las tarjetas y en el modal de zoom/compra.
- **Etiquetas de despacho imprimibles (`/admin`):** Botón para generar la etiqueta de envío lista para imprimir y pegar en el paquete con todos los datos del destinatario.
- **Número de seguimiento de correo:** Campo en el pedido para cargar el código de Correo Argentino / Andreani y enviarlo automáticamente en el mensaje de WhatsApp.
- **Adjuntar foto del comprobante bancario:** Permitir subir la captura de transferencia además del número de referencia.
- **Promociones y cupones:** Descuentos por cantidad (ej. envío bonificado llevando 2 remeras) o códigos promocionales.

---

*Última actualización: 09/12/2026*
