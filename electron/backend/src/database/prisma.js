"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initDatabaseOnFirstRun = initDatabaseOnFirstRun;
exports.getPrisma = getPrisma;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const client_1 = require("@prisma/client");
const adapter_better_sqlite3_1 = require("@prisma/adapter-better-sqlite3");
let prismaInstance = null;
function initDatabaseOnFirstRun(userDataDir) {
    return __awaiter(this, void 0, void 0, function* () {
        if (prismaInstance)
            return prismaInstance;
        fs_1.default.mkdirSync(userDataDir, { recursive: true });
        const dbPath = path_1.default.join(userDataDir, 'mailing.db');
        const isFirstRun = !fs_1.default.existsSync(dbPath);
        const databaseUrl = `file:${dbPath}`;
        process.env.DATABASE_URL = databaseUrl;
        const adapter = new adapter_better_sqlite3_1.PrismaBetterSqlite3({ url: databaseUrl });
        const prisma = new client_1.PrismaClient({ adapter });
        yield prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "SenderConfig" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
      "senderName" TEXT NOT NULL,
      "fromEmail" TEXT NOT NULL,
      "smtpHost" TEXT NOT NULL,
      "smtpPort" INTEGER NOT NULL DEFAULT 587,
      "smtpSecure" BOOLEAN NOT NULL DEFAULT false,
      "smtpUser" TEXT NOT NULL,
      "smtpPass" TEXT NOT NULL,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
        yield prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Recipient" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "nome" TEXT NOT NULL DEFAULT '',
      "email" TEXT NOT NULL UNIQUE,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "lastError" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
        if (isFirstRun) {
            console.log('Banco SQLite criado automaticamente na primeira abertura:', dbPath);
        }
        prismaInstance = prisma;
        return prisma;
    });
}
function getPrisma() {
    if (!prismaInstance) {
        throw new Error('Banco de dados ainda não foi inicializado.');
    }
    return prismaInstance;
}
