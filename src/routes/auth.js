// ====================================================================
// ====================================================================
// {1} RUTAS DE AUTENTICACIÓN (AUTH)
// ====================================================================
// En auth solo tenemos verify y register, ya que el login en nuestro
// sistema solo redirige al portal, cosa que se puede manejar en el
// frontend por ahora.
// ====================================================================

import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'

const auth = new Hono();

// ====================================================================
// [2] ENDPOINT DE REGISTRO (POST /register)
// ====================================================================
auth.post('/register', async (c) => {
    // Si ya existe una cookie válida, no crear un token nuevo.
    const existingToken = getCookie(c, 'userToken');
    if (existingToken) {
        const user = await c.env.DB.prepare('SELECT token FROM users WHERE token = ?')
            .bind(existingToken).first();
        if (user) {
            console.log('Usuario ya tiene sesión activa. Redirigiendo sin crear token.');
            return c.redirect('/portal.html');
        }
    }

    const token = crypto.randomUUID();
    try {
        await c.env.DB.prepare('INSERT INTO users (token) VALUES (?)')
            .bind(token).run();
    } catch (e) {
        console.error('Error insertando a usuario en la base de datos', e)
        return c.html('<p>No se ha podido registrar el usuario. Intentelo denuevo.</p>')
    }

    // Se crea un maxAge de la cookie que expire siempre el 31 de diciembre.
    const currentYear = Intl.DateTimeFormat('es-GT',
        {
            year: 'numeric',
            timeZone: 'America/Guatemala'
        }
    ).format(new Date());

    const endOfYearGT = new Date(`${currentYear}-12-31T23:59:59-06:00`);

    const nowMs = Date.now();
    const endOfYearMs = endOfYearGT.getTime();

    // Math.max se asegura que la cookie dure almenos 1s.
    const cookieAge = Math.max(1, Math.floor((endOfYearMs - nowMs) / 1000));

    c.header('Set-Cookie', `userToken=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${cookieAge}`);
    return c.redirect('/portal.html');
})

// ====================================================================
// [4] ENDPOINT DE VERIFICACIÓN (GET /verify)
// ====================================================================
// Valida la existencia de la cookie y verifica que el token
// esté registrado en la base de datos. Usado por el frontend para 
// proteger rutas privadas de forma silenciosa.
// ====================================================================
auth.get('/verify', async (c) => {
    try {
        const token = getCookie(c, 'userToken');

        if (!token) return c.json({ ok: false }, 401);

        const user = await c.env.DB.prepare('SELECT token FROM users WHERE token = ?')
            .bind(token).first();

        if (!user) return c.json({ ok: false }, 401);
    } catch (e) {
        console.error('Error verificando usuario', e);
        return c.json({ ok: false }, 500);
    }

    // Éxito.
    return c.json({ ok: true });
})

export default auth;
