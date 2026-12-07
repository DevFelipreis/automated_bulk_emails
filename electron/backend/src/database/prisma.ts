import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

let prismaInstance: PrismaClient | null = null;

export async function initDatabaseOnFirstRun(userDataDir: string): Promise<PrismaClient> {
    if (prismaInstance) return prismaInstance;

    fs.mkdirSync(userDataDir, { recursive: true });

    const dbPath = path.join(userDataDir, 'mailing.db');
    const isFirstRun = !fs.existsSync(dbPath);
    const databaseUrl = `file:${dbPath}`;

    process.env.DATABASE_URL = databaseUrl;

    const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
    const prisma = new PrismaClient({ adapter });

    await prisma.$executeRawUnsafe(`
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

    await prisma.$executeRawUnsafe(`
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
}

export function getPrisma(): PrismaClient {
    if (!prismaInstance) {
        throw new Error('Banco de dados ainda não foi inicializado.');
    }
    return prismaInstance;
}