import winston from "winston";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dir = dirname(fileURLToPath(import.meta.url));
const logsDir = join(__dir, "../logs");
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: join(__dir, "../logs/error.log"), level: "error" }),
        new winston.transports.File({ filename: join(__dir, "../logs/combined.log") }),
    ],
});

export default logger;
