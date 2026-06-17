// ============================================================================
// [1] IMPORTACIONES Y CONFIGURACIÓN
// ============================================================================
import { Hono } from 'hono'

const feed = new Hono()

// ============================================================================
// [2] ENDPOINT: GET / (OBTENER EL FEED DE AVISOS)
// ============================================================================
feed.get("/", async (c) => {
    // Generamos un timestamp actual en UTC (YYYY-MM-DD HH:MM:SS)
    // para compararlo con la fecha de expiración en la base de datos.
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

    try {
        // --------------------------------------------------------------------
        // A) Seleccionamos las noticias vigentes.
        // --------------------------------------------------------------------
        const res = await c.env.DB.prepare('SELECT * FROM notices WHERE expiration_date > ? ORDER BY creation_date DESC')
            .bind(now)
            .all();

        // --------------------------------------------------------------------
        // B) Validamos si la consulta fue exitosa y si devolvió registros.
        // --------------------------------------------------------------------
        if (res.success && res.results.length > 0) {
            const notices = res.results

            const currentFeed = notices.map(notice =>
                `
                <div class="noticeCard">
                    <div class="titleContainer txtNormal">${notice.title}</div>
                    <div class="textContainer txtSmall">${notice.body}</div>
                </div>
                `
            ).join(" ");


            return c.html(currentFeed, 200);
        } else {
            // Si no hay noticias devuelve un HTML.
            return c.html("<h1 class='txtSmall'>No hay noticias actualmente.</h1>", 200);
        }
    } catch (e) {
        // --------------------------------------------------------------------
        // C) MANEJO DE ERRORES E INFORME
        // --------------------------------------------------------------------
        // Cualquier error en la consulta o el procesamiento.
        console.error("Error al obtener el feed: ", e);

        // Retornamos una respuesta HTML de error con el código de estado 500.
        return c.html("<h1 class='txtSmall'>Error al obtener el feed.</h1>", 500);
    }
})

export default feed;
