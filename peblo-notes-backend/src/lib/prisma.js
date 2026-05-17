// src/lib/prisma.js — works perfectly with Prisma 5
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export default prisma;
