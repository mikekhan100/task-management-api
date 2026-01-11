import dotenv from 'dotenv';
dotenv.config(); // Load env vars first!

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const password = process.env.DB_PASSWORD;
console.log('DB_PASSWORD type:', typeof password);
console.log('DB_PASSWORD value:', password ? '***SET***' : 'NOT SET');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'task_management',
    user: 'postgres',
    password: password || '',
});

const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({ adapter });