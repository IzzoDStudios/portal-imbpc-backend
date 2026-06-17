# Portal IMBPC — Backend

Creado por Mario Meléndez, todos los derechos del código reservados a Kahuna Agency ©.

Es un Worker de Cloudflare que recibe correos de remitentes autorizados, los clasifica automáticamente usando la API de **Google Gemini Flash** (extrayendo grado y expiración sugerida) y expone una API con **Hono** y **Cloudflare D1** para alimentar el feed de avisos.

## Desarrollo Local

### Requisitos
* Node.js v18+ (solo para tooling y CLI local)
* Cuenta de Cloudflare con base de datos D1

### Setup rápido
1. **Instalar dependencias:** `npm install`
2. **Configurar secretos:** Crea `.dev.vars` en la raíz con `API_KEY_AI_IMBPC = <tu_gemini_api_key>`
3. **Inicializar base de datos local:** `wrangler d1 execute portalImbpc-db --local --file=./schema.sql`
4. **Correr servidor local:** `npm run dev`
5. **Desplegar a producción:** `npm run deploy`

---

## API & Funcionamiento

### Endpoints (Bajo el prefijo `/api`)
* `POST /auth/register` — Crea sesión sin contraseña y devuelve una cookie `HttpOnly`.
* `GET /auth/verify` — Valida la sesión activa para el frontend.
* `GET /feed` — Devuelve el fragmento de HTML con los avisos vigentes ordenados por fecha.

### Flujo del Email Handler
El Worker intercepta correos entrantes mediante *Email Routing*, valida que el emisor esté autorizado, consulta a Gemini para definir el grado (`target_schedule`) y fecha de expiración, limpia las etiquetas `"Para:"` del contenido HTML y guarda el aviso en la tabla `notices`.

---

## Base de Datos & Documentación

* **Esquema de Base de Datos:** Toda la estructura física actual (`users`, `headquarters`, `schedule`, `notices`, `users_schedule`, `tokens_schedule`) se encuentra definida en [schema.sql](./schema.sql).
* **Documentación Adicional:** Consulta la carpeta [MD/](./MD/) para más detalles:
  * [decisiones_arquitectura.md](./MD/decisiones_arquitectura.md)
  * [deudas_tecnicas.md](./MD/deudas_tecnicas.md)
  * [AGENTS.md](./MD/AGENTS.md)
