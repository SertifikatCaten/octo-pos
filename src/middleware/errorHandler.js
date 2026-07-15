const fs = require('fs');
const path = require('path');

const errorHandler = (err, req, res, next) => {
    console.error('ERROR:', err.message || err);

    const logDir = path.join(__dirname, '../../logs');
    const logFile = path.join(logDir, 'error.log');
    const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${err.message || 'Unknown error'}\n${err.stack || ''}\n---\n`;
    
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
    }
    fs.appendFile(logFile, logEntry, (fsErr) => {
        if (fsErr) console.error('Gagal menulis log:', fsErr);
    });

    const statusCode = err.status || 500;
    const message = err.message || 'Terjadi kesalahan pada server';

    res.status(statusCode).json({
        error: message
    });
};

module.exports = errorHandler;