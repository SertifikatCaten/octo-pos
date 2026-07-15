const fs = require('fs');
const path = require('path');

const requestLogger = (req, res, next) => {
    const logDir = path.join(__dirname, '../../logs');
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
    }
    const logFile = path.join(logDir, 'access.log');
    const logEntry = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`;
    fs.appendFile(logFile, logEntry, (err) => {
        if (err) console.error('Gagal menulis access log:', err);
    });
    next();
};

module.exports = requestLogger;