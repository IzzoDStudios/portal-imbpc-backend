# Deudas Técnicas y Oportunidades de Mejora - Portal IMBPC Backend

Este documento detalla los puntos de **deuda técnica, riesgos latentes y mejoras arquitectónicas** identificados en el proyecto actual. Se clasifican según su impacto en el sistema y prioridad de atención.

---

## 1. Riesgos de Ejecución (Críticos)

### ⚠️ Filtro de Inserción por Grado Incompleto (Ambigüedad de Ciclo)
* **Ubicación:** `src/index.js` (Línea de inserción de avisos)
* **Descripción:** Actualmente, para insertar un aviso en un grado específico, la consulta SQL solo filtra por el nombre del grado (`scheduleName`), ignorando el ciclo escolar (`ciclo`).
* **Impacto:** Si existen grados con el mismo nombre en diferentes ciclos (ej. "1ro Básico" en Ciclo 2025 y "1ro Básico" en Ciclo 2026), la consulta podría devolver el ID equivocado y enviar avisos a alumnos del ciclo pasado o futuro.
* **Solución propuesta:** Actualizar el esquema y las consultas para que la IA y la base de datos requieran identificar la combinación única de `name` + `ciclo_id`.

### ⚠️ Filtro de Cookie para Servir el Feed
* **Ubicación:** `src/routes/feed.js`
* **Descripción:** Actualmente, el feed se sirve automaticamente al llamar, y el front decide cuando se sirve.
* **Impacto:** Si hay datos sensibles publicados, cualquiera puede truquear el front para ver el feed sin pasar por la verificacion.
* **Solución propuesta:** Verificar la cookie del usuario tambien en el feed.

### 🛑 Tabla de "Rechazados / Pendientes" Inexistente
* **Ubicación:** `src/index.js`
* **Descripción:** Si el correo recibido no contiene el comentario HTML esperado, la IA devuelve `"none"` en `target_schedule`. El programa simplemente hace un `return;` y desecha el correo.
* **Impacto:** Si un correo legítimo e importante no tiene el comentario HTML por un descuido humano, el correo **se perderá para siempre** sin dejar rastro ni permitir una corrección manual.
* **Solución propuesta:** Crear una tabla en D1 llamada `discarded_emails` (con columnas para `from`, `subject`, `body_raw`, `received_at`) y guardar allí los correos con estatus `"none"` para que los administradores puedan revisarlos desde un panel.

---

## 2. Elementos Faltantes y Bugs UI (Prioridad Alta)

### 📱 Ruptura de UI en Móviles por Textos Extensos
* **Ubicación:** Frontend CSS (`portal.css` / layout base)
* **Descripción:** Si el texto del cuerpo del correo es demasiado largo, contiene tablas grandes o palabras inusualmente extensas (como enlaces directos), el cuadro (card) se rompe y desborda horizontalmente en dispositivos móviles.
* **Impacto:** Experiencia de usuario pobre e interfaz ilegible en pantallas pequeñas (celulares).
* **Solución propuesta:** Añadir reglas de protección contra desbordamiento en el CSS, como `word-break: break-word;`, `overflow-wrap: anywhere;` y esconder el `overflow-x` en las tarjetas.

### 📎 Soporte Nulo para Archivos Adjuntos (Attachments)
* **Ubicación:** `src/index.js` y `src/routes/feed.js`
* **Descripción:** La tabla `notices` cuenta con la columna `attachments TEXT NULL`, pero el código actual ignora los adjuntos del correo procesado.
* **Impacto:** Si la escuela envía un aviso con un PDF o imagen adjunta, se pierden. Los alumnos nunca podrán ver el material de apoyo.
* **Solución propuesta:** Utilizar un bucket de Cloudflare R2. Al procesar el correo, extraer adjuntos con `PostalMime`, subirlos a R2, y guardar las URLs públicas serializadas en la base de datos.

---

## 3. Limitaciones del Feed y API (Prioridad Media)

### 🐢 Falta de Paginación en `/feed`
* **Ubicación:** `src/routes/feed.js`
* **Descripción:** La consulta extrae todas las noticias activas de golpe (`SELECT * FROM notices WHERE expiration_date > ?`).
* **Impacto:** A mitad de año podría haber cientos de avisos activos. Descargar y renderizar todo el HTML simultáneamente ralentizará severamente la carga inicial del portal.
* **Solución propuesta:** Implementar paginación básica (`LIMIT` y `OFFSET`) o *Infinite Scroll* en HTMX pasando un parámetro `?page=X`.

### 👤 Autor y Metadatos Omitidos en el Feed
* **Ubicación:** `src/routes/feed.js`
* **Descripción:** El endpoint genera tarjetas HTML que solo muestran título y cuerpo, ignorando metadatos que ya existen en D1 (`notice.autor`, `notice.creation_date`).
* **Impacto:** Los estudiantes no saben quién escribió el aviso ni qué tan reciente es.
* **Solución propuesta:** Modificar la plantilla literal en el backend para incluir una etiqueta con el autor y la fecha formateada.

### 💬 Renderizado Crudo de Citas (Quotes / Replies)
* **Ubicación:** Frontend CSS / HTML procesado
* **Descripción:** Los correos que son producto de una "Respuesta" (Reply-to) incluyen bloques de citas (`<blockquote>` o similares) que se muestran crudos o descuadrados en el portal.
* **Impacto:** Contaminación visual en el feed con correos antiguos anidados.
* **Solución propuesta:** Filtrar los `<blockquote>` de respuestas anteriores en el backend antes de guardar, o aplicarles CSS específico (colapsables o con opacidad baja) en el frontend.

---

## 4. Deuda de Código y Configuración (Prioridad Baja)

### 🧹 Lista de Remitentes Autorizados Hardcodeada
* **Ubicación:** `src/index.js`
* **Descripción:** El array `emailAccepted` con la lista de correos autorizados está "quemado" en el código fuente. Aunque la validación sí se ejecuta y bloquea intrusos, gestionar los accesos es engorroso.
* **Impacto:** Fricción operativa (Prioridad Baja). Si un nuevo administrador necesita publicar avisos, se requiere que un desarrollador modifique el código y vuelva a desplegar el Worker.
* **Solución propuesta:** Migrar esta lista a una tabla en D1 (ej. `authorized_senders`) o a las variables de entorno (`wrangler.jsonc`), permitiendo altas y bajas sin tener que tocar el código de producción.

### 🧪 Ausencia de Pruebas Automatizadas
* **Ubicación:** Todo el repositorio.
* **Descripción:** No existen tests en la carpeta `test/` (Vitest).
* **Impacto:** Riesgo alto de introducir bugs silenciosos en futuras actualizaciones del prompt de Gemini o la base de datos.
* **Solución propuesta:** Crear pruebas simulando correos de entrada y verificando la inserción local en D1 en memoria.

---

## 5. Histórico de Solucionados ✅

### ✅ [SOLUCIONADO] Instrucciones de Enrutamiento Visibles en el Feed ("Para:")
* **Estado:** Corregido. Se implementó una expresión regular (`emailHtml.replace(/Para:[\s\S]*?\./i, '')`) en `index.js` que elimina la directiva interna de la IA antes de guardarla en la base de datos. Ahora los estudiantes solo ven el cuerpo del mensaje limpio.

### ✅ [SOLUCIONADO] Desconexión entre Grados de la IA y Base de Datos (Falta de Contexto)
* **Estado:** Corregido. Mario arregló la sintaxis inyectando la lista real de `schedule` desde D1 directamente al prompt de Gemini, garantizando que la IA siempre devuelva nombres de grados exactos y registrados.