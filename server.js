require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_CODE = process.env.ADMIN_ACCESS_CODE || 'TEINCO-ADMIN-2026';
const SESSION_TOKEN = 'admin-session-teinco-2026';
const OPENAI_API_KEY = (process.env.OPENAI_API_KEY || '').trim();
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const openai = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database(path.join(__dirname, 'teinco_orienta.db'), (err) => {
    if (err) {
        console.error('Error al conectar con SQLite:', err.message);
    } else {
        console.log('Base de datos SQLite conectada.');
    }
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS dependencias (
        id_dependencia INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre_dependencia TEXT NOT NULL UNIQUE,
        descripcion TEXT NOT NULL,
        ubicacion TEXT NOT NULL,
        horario TEXT NOT NULL,
        contacto TEXT NOT NULL,
        palabras_clave TEXT NOT NULL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS consultas (
        id_consulta INTEGER PRIMARY KEY AUTOINCREMENT,
        pregunta_usuario TEXT NOT NULL,
        dependencia TEXT NOT NULL,
        respuesta_bot TEXT NOT NULL,
        fecha_consulta TEXT NOT NULL
    )`);

    db.get('SELECT COUNT(*) AS total FROM dependencias', (err, row) => {
        if (!err && row && row.total === 0) {
            const stmt = db.prepare(`INSERT INTO dependencias 
                (nombre_dependencia, descripcion, ubicacion, horario, contacto, palabras_clave) 
                VALUES (?, ?, ?, ?, ?, ?)`);

            stmt.run(
                'Registro y Control',
                'Certificados de estudio, notas, horarios académicos, cancelación de materias y grados.',
                'Bloque A - Piso 2, Oficina 201',
                'Lunes a viernes de 8:00 a.m. a 7:00 p.m.',
                'registroycontrol@teinco.edu.co | Ext. 105',
                'certificado,certificados,nota,notas,horario,horarios,materia,materias,grado,grados,constancia,historial,registro,control'
            );
            stmt.run(
                'Cartera y Finanzas',
                'Recibos de matrícula, financiación, acuerdos de pago, saldos y facturación.',
                'Bloque A - Piso 1, Ventanilla 3',
                'Lunes a viernes de 8:00 a.m. a 6:00 p.m.',
                'cartera@teinco.edu.co | Ext. 110',
                'pago,pagos,recibo,recibos,cartera,financiacion,cuota,cuotas,saldo,matricula,factura,credito,abono'
            );
            stmt.run(
                'Admisiones',
                'Inscripción de aspirantes nuevos, requisitos de ingreso, homologaciones y entrevistas.',
                'Bloque Principal - Piso 1, Oficina 102',
                'Lunes a sábado de 8:00 a.m. a 6:00 p.m.',
                'admisiones@teinco.edu.co | Ext. 101',
                'admision,admisiones,inscripcion,inscribirme,requisito,requisitos,homologacion,nuevo,aspirante,ingreso,carrera'
            );
            stmt.run(
                'Bienestar Institucional',
                'Apoyo psicológico, actividades culturales y deportivas, becas y acompañamiento estudiantil.',
                'Bloque B - Piso 1, Sala Bienestar',
                'Lunes a viernes de 8:00 a.m. a 6:00 p.m.',
                'bienestar@teinco.edu.co | Ext. 115',
                'bienestar,psicologia,psicologico,deporte,deportes,cultura,beca,becas,apoyo,salud,actividad'
            );

            stmt.finalize();
        }
    });
});

function buscarDependenciaLocal(pregunta, rows) {
    const textoNormalizado = pregunta
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    return rows.find((dep) =>
        dep.palabras_clave
            .split(',')
            .some((palabra) => textoNormalizado.includes(palabra.trim()))
    );
}

function construirRespuestaLocal(pregunta, rows) {
    const depEncontrada = buscarDependenciaLocal(pregunta, rows);
    const dependenciaFinal = depEncontrada
        ? depEncontrada.nombre_dependencia
        : 'Fuera del ámbito institucional';

    const respuestaBot = depEncontrada
        ? `Tu consulta corresponde a ${depEncontrada.nombre_dependencia}.\n• Qué gestiona: ${depEncontrada.descripcion}\n• Ubicación: ${depEncontrada.ubicacion}\n• Horario: ${depEncontrada.horario}\n• Contacto: ${depEncontrada.contacto}`
        : 'No cuento con esa información; este asistente está realizado únicamente para motivos institucionales de TEINCO (Admisiones, Registro y Control, Cartera y Finanzas y Bienestar Institucional).';

    return { dependenciaFinal, respuestaBot };
}

async function generarRespuestaConIA(pregunta, rows) {
    const contextoDependencias = rows
        .map(
            (d) =>
                `- ${d.nombre_dependencia}: Gestiona (${d.descripcion}) | Ubicación: ${d.ubicacion} | Horario: ${d.horario} | Contacto: ${d.contacto}`
        )
        .join('\n');

    const systemPrompt = `Eres TEINCO Orienta, el asistente virtual de orientación institucional de TEINCO.
Responde de forma amable, clara, breve y concisa en español.
Solo debes orientar sobre trámites y servicios institucionales de TEINCO usando exactamente esta información:
${contextoDependencias}

Si la pregunta es ajena a TEINCO o no corresponde a ninguna dependencia, indícalo con amabilidad y aclara que solo atiendes consultas institucionales de TEINCO.
Responde ÚNICAMENTE con un objeto JSON válido con este formato exacto:
{"dependencia":"Nombre exacto de la dependencia o Fuera del ámbito institucional","respuesta":"Texto de respuesta claro con viñetas si aplica"}`;

    const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: pregunta }
        ]
    });

    const contenido = completion.choices?.[0]?.message?.content || '';
    const parsed = JSON.parse(contenido);
    const depLocal = buscarDependenciaLocal(pregunta, rows);

    const dependenciaFinal =
        parsed.dependencia ||
        (depLocal ? depLocal.nombre_dependencia : 'Fuera del ámbito institucional');

    const respuestaBot =
        parsed.respuesta || construirRespuestaLocal(pregunta, rows).respuestaBot;

    return { dependenciaFinal, respuestaBot };
}

app.post('/api/chat', (req, res) => {
    const { pregunta } = req.body;

    if (!pregunta || typeof pregunta !== 'string' || !pregunta.trim()) {
        return res.status(400).json({ error: 'Por favor escribe una consulta válida.' });
    }

    const preguntaLimpia = pregunta.trim();

    db.all('SELECT * FROM dependencias', async (err, rows) => {
        if (err) {
            console.error('Error al consultar dependencias:', err.message);
            return res.status(500).json({ error: 'Error interno al consultar las dependencias.' });
        }

        let resultado;
        if (openai) {
            try {
                resultado = await generarRespuestaConIA(preguntaLimpia, rows);
            } catch (aiErr) {
                console.error('Error con IA, usando respuesta local:', aiErr.message);
                resultado = construirRespuestaLocal(preguntaLimpia, rows);
            }
        } else {
            resultado = construirRespuestaLocal(preguntaLimpia, rows);
        }

        const { dependenciaFinal, respuestaBot } = resultado;
        const fecha = new Date().toLocaleString('es-CO');

        db.run(
            `INSERT INTO consultas (pregunta_usuario, dependencia, respuesta_bot, fecha_consulta) VALUES (?, ?, ?, ?)`,
            [preguntaLimpia, dependenciaFinal, respuestaBot, fecha],
            function (insertErr) {
                if (insertErr) {
                    console.error('Error al guardar consulta:', insertErr.message);
                    return res.status(500).json({ error: 'Error al registrar la consulta.' });
                }

                res.json({
                    id_consulta: this.lastID,
                    dependencia: dependenciaFinal,
                    respuesta: respuestaBot,
                    fecha
                });
            }
        );
    });
});

app.post('/api/login', (req, res) => {
    const { codigo } = req.body;
    if (codigo === ADMIN_CODE) {
        return res.json({
            ok: true,
            token: SESSION_TOKEN
        });
    }
    return res.status(401).json({ ok: false, error: 'Código de administrador incorrecto.' });
});

app.post('/api/logout', (req, res) => {
    return res.json({ ok: true, message: 'Sesión cerrada correctamente.' });
});

app.get('/api/consultas', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.includes(SESSION_TOKEN)) {
        return res.status(401).json({ error: 'No autorizado.' });
    }

    db.all('SELECT * FROM consultas ORDER BY id_consulta DESC', (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Error al obtener consultas.' });
        }
        res.json(rows);
    });
});

app.listen(PORT, () => {
    console.log(`TEINCO Orienta ejecutándose en http://localhost:${PORT}`);
});