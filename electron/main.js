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
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const prisma_1 = require("../electron/backend/src/database/prisma");
electron_1.app.whenReady().then(() => __awaiter(void 0, void 0, void 0, function* () {
    const userDataDir = electron_1.app.getPath('userData');
    yield (0, prisma_1.initDatabaseOnFirstRun)(userDataDir);
    // Aqui você inicia seu servidor Express/rotas já com o banco pronto
    // e em seguida cria a BrowserWindow
}));
