# Registro de Decisiones de Arquitectura

Este documento registra las decisiones de diseño y desarrollo estructurales implementadas en el Portal IMB-PC, con el objetivo de justificar las elecciones técnicas del proyecto.

## 1. Autenticación sin Contraseña

**Contexto:** Se requiere un sistema de baja friccion, es una herramienta nueva en un contexto escolar con sistemas ya establecidos.
**Decisión:** 
- El botón de ingreso genera una solicitud POST a `/register`.
- El backend crea un UUID (`crypto.randomUUID()`) y lo almacena en la BD.
- Este token se transfiere al navegador como una cookie `HttpOnly`.
**Justificación:** 
Agiliza el acceso manteniendo un nivel de seguridad óptimo. Al ser una cookie `HttpOnly`, el token queda protegido contra vulnerabilidades XSS en el cliente. Al menos, en la fase inicial la poca friccion ayuda a su adopcion.

## 2. Separación Lógica de Verificación (/register y /verify)

**Contexto:** Es necesario controlar el acceso de manera que el usuario autenticado no deba iniciar sesión repetidamente, y que el usuario no autenticado no pueda acceder al portal.
**Decisión:**
- `/register` Crea un token nuevo y lo guarda en la BD, devolviendo una cookie que se enviara a /verify cada vez que el usuario ingrese.
- `/verify` No es un login como tal, mas bien es un metodo para verificar cookies del lado del frontend. Si el usuario intenta saltarse la pagina de registro sin tener cookie, es redirigido a la pagina de registro, y viceversa. En ambos casos, se redirige al usuario a la pagina que deberia estar visitando.
**Justificación:**
Se deben manejar multiples redirecciones dependiendo el caso, y esta es una forma ligera de hacerlo sin la necesidad de conocer cada caso en el que se use.

## 3. Preservación del HTML del Correo Electrónico

**Contexto:** Los avisos originados por correo electrónico pueden contener formatos o estructuras diversas.
**Decisión:**
- Se almacena directamente el HTML proporcionado por el correo electrónico en la base de datos para ser renderizado en el portal.
**Justificación:**
Conservar el HTML original previene problemas de compatibilidad y pérdida de estilos, garantizando que el diseño y la intención del autor del aviso se mantengan intactos al mostrarse al usuario final.

## 4. Filtrado Regex en el Cuerpo del Correo

**Contexto:** Los administradores incluyen comandos de enrutamiento en el cuerpo del correo (ej. `Para: 1ro Basico.`) que la IA debe procesar.
**Decisión:** 
- Antes de insertar el aviso en la base de datos, se ejecuta la expresión regular `/Para:[\s\S]*?\./i` para eliminar dicho comando del HTML resultante.
**Justificación:**
Permite a la inteligencia artificial enrutar adecuadamente los avisos sin exponer las instrucciones operativas internas a los estudiantes y padres.

## 5. Carga de Avisos mediante HTMX

**Contexto:** El portal requiere consumir el endpoint del backend para visualizar los avisos asíncronamente.
**Decisión:** 
- Se implementó HTMX (`hx-get` y `hx-trigger="auth-ready from:body"`) para realizar la petición una vez que se haya autenticado que el usuario posee una cookie. Ocurre el evento auth-ready cuando el script checkAuth.js se ejecuta exitosamente.
**Justificación:**
Disminuye la complejidad del frontend al delegar el manejo de peticiones y estados de carga al HTML, evitando la dependencia de frameworks de JavaScript y optimizando el rendimiento general, ademas permite una logica de autenticacion simple.
