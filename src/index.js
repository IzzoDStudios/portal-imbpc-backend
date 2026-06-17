// ============================================================================
// [1] IMPORTACIONES DE DEPENDENCIAS Y MÓDULOS
// ============================================================================
import { Hono } from 'hono'
import PostalMime from "postal-mime"
import { decodeWords } from "postal-mime"
import feed from './routes/feed.js'
import auth from './routes/auth.js'

// ============================================================================
// [2] CONFIGURACIÓN DEL ENRUTADOR HTTP (HONO)
// ============================================================================
// El frontend y la API comparten el mismo dominio (portal.kahuna.li),
// por lo que no se requiere CORS. Las cookies se manejan same-origin.
// ============================================================================
const app = new Hono().basePath('/api');

app.route('/feed', feed);
app.route('/auth', auth)

// ============================================================================
// [3] FUNCIÓN CORE: callAI (INTEGRACIÓN CON GOOGLE GEMINI)
// ============================================================================
// Propósito:
// Toma el contenido de un correo electrónico y utiliza inteligencia artificial
// para analizarlo, extraer datos clave y estructurarlos en un formato JSON.
// ============================================================================
async function callAI(emailText, env) {
    // contexto temporal a la IA sobre la fecha actual.
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);


    const currentYear = new Intl.DateTimeFormat('es-GT',
        {
            year: 'numeric',
            timeZone: 'America/Guatemala'
        }
    ).format(new Date());

    const currentYearInt = parseInt(currentYear, 10);


    let currentSchedules;
    try {
        // Toma las actividades, grados o campañas actualmente activas en la base de datos.
        currentSchedules = await env.DB.prepare('SELECT name FROM schedule WHERE cycle = ?')
            .bind(currentYearInt).all()
    } catch (e) {
        console.error('Error ingresando a la bd: ', e);
    }

    const currentScheduleList = currentSchedules.results.map(schedule => schedule.name).join(", ")

    const prompt = `Current UTC time: ${now}

        Analyze this email and return ONLY a JSON object.
        First, search at the very beginning of the email text for a pattern like "Para:(Grades)" (for example: "Para: 5to Primaria" or "Para: Todos").
        Extract the target grades, activity, or campaign from that specific line.
        If that "Para:..." line does NOT exist at the beginning, you MUST return exactly this JSON:
        { "target_schedule": "none" }

        The object must have:
        - target_schedule (array of strings): list of grade names this notice applies to based on the "Para:..." line. If it applies to everyone, return "General". Always return an array.
        - relevance (string): "low" | "medium" | "high"
        - expiration_timestamp (string): in format YYYY-MM-DD HH:MM:SS based on:
            - low: 1 to 15 days
            - medium: 15 to 30 days
            - high: 30 to 45 days
        Choose within the range based on urgency, impact, and longevity.

        Current Schedule:
        ${currentScheduleList}

        Text Email:
        ${emailText}`;


    const urlGemini = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${env.API_KEY_AI_IMBPC}`;

    const res = await fetch(urlGemini, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                // Se fuerza al modelo a responder estrictamente con JSON.
                response_mime_type: 'application/json'
            }
        })
    });

    // ------------------------------------------------------------------------
    // PROCESAMIENTO DE LA RESPUESTA DE LA IA
    // ------------------------------------------------------------------------
    const resJson = await res.json();
    let raw;

    try {
        raw = resJson.candidates[0].content.parts[0].text;
    } catch (e) {
        console.error('Respuesta no deseada por Gemini ', e, ' Json Recibido: ', JSON.stringify(resJson))
    }
    const result = JSON.parse(raw);
    return result;
}

// ============================================================================
// [4] EXPORTACIÓN DEL WORKER DE CLOUDFLARE
// ============================================================================
export default {
    fetch: app.fetch,

    // ------------------------------------------------------------------------
    // MANEJADOR DE CORREOS ELECTRÓNICOS (EMAIL ROUTING)
    // ------------------------------------------------------------------------
    async email(message, env, ctx) {
        // Remitentes Autorizados.
        // TODO: Quitar el hardcodeo de remitentes autorizados y
        // pasarlos a la bd
        const emailAccepted = ['izzodstudios@gmail.com', 'mariojosemelendezvasquez@gmail.com', 'guillermo.jaureguiimbpc@gmail.com', 'yessica.mashimbpc@gmail.com', 'beltervasquez.imbpc@gmail.com'];
        const autor = message.from.toLowerCase();


        if (!emailAccepted.includes(autor)) {
            console.warn("Email no autorizado. Email:", autor);
            return;
        }

        try {
            // ================================================================
            // PASO 1: EXTRACCIÓN Y PARSEO DEL CORREO
            // ================================================================
            const rawSubject = message.headers.get('subject');
            const title = decodeWords(rawSubject);
            const rawEmail = await new Response(message.raw).text();
            const parsedEmail = await PostalMime.parse(rawEmail);
            const emailText = parsedEmail.text; // Se usa para el prompt de la IA.
            const emailHtml = parsedEmail.html; // Es lo que se guarda en la BD.
            let aiRes;

            // ================================================================
            // PASO 2: INVOCACIÓN DE LA IA
            // ================================================================
            // Pasamos el correo a Gemini para que detecte 
            //los comentarios HTML y genere los metadatos.
            try {
                aiRes = await callAI(emailText, env);
            } catch (e) {
                console.error('Gemini falló:', e);
                return;
            }

            const emailRelevance = aiRes.relevance;
            const expirationSuggested = aiRes.expiration_timestamp;
            const targetScheduleSuggested = aiRes.target_schedule;
            const cleanEmailHtml = emailHtml.replace(/Para:[\s\S]*?\./i, ''); // Quita el 'Para: x grados' del html del email.

            // ================================================================
            // PASO 3: FILTRO DE CORREOS SIN FORMATO (RECHAZADOS)
            // ================================================================
            // Si la IA devuelve "none" en target_schedule, significa que
            // no encontró el comentario HTML necesario. El correo se ignora.
            if (targetScheduleSuggested === "none") {
                console.warn('Email ignorado, no encontro grado objetivo, autor: ', autor, ", lo que la IA recomendo: ", targetScheduleSuggested);
                return;
                // TODO: Mandar a una tabla de "Rechazados" para revision manual.
            }

            // ================================================================
            // PASO 4: REGISTRO EN LA BASE DE DATOS (CLOUDFLARE D1)
            // ================================================================
            // La IA devuelve un array con los grados detectados.
            // Iteramos sobre cada uno para crear los registros.
            for (const scheduleName of targetScheduleSuggested) {
                try {
                    const scheduleId = (await env.DB.prepare(`SELECT id FROM schedule WHERE name = ?`)
                        .bind(scheduleName).first())?.id;

                    if (!scheduleId) {
                        console.error('Actividad/Grado no encontrado en BD:', scheduleName);
                        continue;
                    }

                    await env.DB.prepare('INSERT INTO notices(id_schedule, title, autor, body, expiration_date) VALUES (?, ?, ?, ?, ?)')
                        .bind(scheduleId, title, autor, cleanEmailHtml, expirationSuggested).run();

                } catch (e) {
                    console.error('Error insertando noticia para actividad/grado:', scheduleName, e);
                }
            }

            console.log('Email insertado correctamente, relevancia: ', emailRelevance);

        } catch (e) {
            // Captura de seguridad global para evitar que el Worker colapse
            // ante un error inesperado en todo el proceso de email.
            console.error('Error general en email handler:', e);
        }
    }
};