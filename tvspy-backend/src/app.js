const http = require('http');
const express = require('express');
const cors = require('cors');

// Inicializar servicios y base de datos
require('./database/database');
const tvheadendService = require('./services/tvheadendService');
const versionService = require('./services/versionService');
const wsServer = require('./websocket/wsServer');

// Rutas
const configRoutes = require('./routes/configRoutes');
const registriesRoutes = require('./routes/registriesRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');
const tvheadendRoutes = require('./routes/tvheadendRoutes');
const docsRoutes = require('./routes/docsRoutes');
const systemRoutes = require('./routes/systemRoutes');

const app = express();
const port = process.env.PORT || 3001;

app.disable('x-powered-by');

// Middlewares
app.use(cors());
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas de la API
app.use('/api', configRoutes);
app.use('/api', registriesRoutes);
app.use('/api', statisticsRoutes);
app.use('/api', tvheadendRoutes);
app.use('/api', docsRoutes);
app.use('/api', systemRoutes);

// Endpoint de salud
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        tvheadend: tvheadendService.status,
        timestamp: new Date().toISOString()
    });
});

// Crear servidor HTTP para acoplar WebSockets
const server = http.createServer(app);

// Inicializar servidor WebSocket en /ws
wsServer.init(server);

// Iniciar cliente de TVHeadend
tvheadendService.init();

// Iniciar servidor
const appVersion = versionService.getLocalVersion();
server.listen(port, () => {
    console.log(`=================================`);
    console.log(` TVSPY Backend v${appVersion} Activo`);
    console.log(` HTTP API: http://localhost:${port}/api`);
    console.log(` WebSocket: ws://localhost:${port}/ws`);
    console.log(`=================================`);
});

// Manejo de apagado graceful
const handleShutdown = () => {
    console.log('Cerrando servidor TVSPY...');
    wsServer.destroy();
    const forceExitTimer = setTimeout(() => process.exit(0), 5000);
    forceExitTimer.unref();
    server.close(() => {
        clearTimeout(forceExitTimer);
        process.exit(0);
    });
    if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
    }
};

process.on('SIGTERM', handleShutdown);
process.on('SIGINT', handleShutdown);
