const BASE_URL = 'http://localhost:3000';
const ADMIN_CODE = process.env.ADMIN_ACCESS_CODE || 'TEINCO-ADMIN-2026';

async function runTests() {
    console.log('--- Iniciando pruebas de conexión y endpoints ---\n');

    const chatRes = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pregunta: '¿Cómo solicito un certificado de estudio?' })
    });
    const chatData = await chatRes.json();
    console.log('1. POST /api/chat -> Status:', chatRes.status, '| Dependencia:', chatData.dependencia);
    if (!chatRes.ok || !chatData.respuesta) {
        throw new Error('Falló /api/chat');
    }

    const outOfScopeRes = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pregunta: '¿Cómo quedó el partido de fútbol ayer?' })
    });
    const outOfScopeData = await outOfScopeRes.json();
    console.log('2. POST /api/chat (fuera de ámbito) -> Status:', outOfScopeRes.status, '| Dependencia:', outOfScopeData.dependencia);
    if (!outOfScopeRes.ok || outOfScopeData.dependencia !== 'Fuera del ámbito institucional') {
        throw new Error('Falló el filtro institucional en /api/chat');
    }

    const unauthRes = await fetch(`${BASE_URL}/api/consultas`);
    console.log('3. GET /api/consultas (sin token) -> Status:', unauthRes.status);
    if (unauthRes.status !== 401) {
        throw new Error('Se esperaba 401 al consultar /api/consultas sin autorización');
    }

    const badLoginRes = await fetch(`${BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: 'CODIGO-FALSO' })
    });
    console.log('4. POST /api/login (código inválido) -> Status:', badLoginRes.status);
    if (badLoginRes.status !== 401) {
        throw new Error('Se esperaba 401 con código incorrecto');
    }

    const loginRes = await fetch(`${BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: ADMIN_CODE })
    });
    const loginData = await loginRes.json();
    console.log('5. POST /api/login (código válido) -> Status:', loginRes.status);
    if (!loginRes.ok || !loginData.token) {
        throw new Error('Falló el inicio de sesión con código de administrador');
    }

    const token = loginData.token;

    const consultasRes = await fetch(`${BASE_URL}/api/consultas`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const consultasData = await consultasRes.json();
    console.log('6. GET /api/consultas (con token) -> Status:', consultasRes.status, '| Registros:', consultasData.length);
    if (!consultasRes.ok || !Array.isArray(consultasData)) {
        throw new Error('Falló la lectura de consultas protegidas');
    }

    const logoutRes = await fetch(`${BASE_URL}/api/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    console.log('7. POST /api/logout -> Status:', logoutRes.status);

    console.log('\n¡Todas las pruebas pasaron correctamente!');
}

runTests().catch((err) => {
    console.error('\nError en las pruebas:', err.message);
    process.exit(1);
});