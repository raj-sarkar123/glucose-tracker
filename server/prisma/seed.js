import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

if (process.env.DATABASE_URL && !process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL;
}

const prisma = new PrismaClient();

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

function getTodayDateParts(timeZone = APP_TIMEZONE) {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [year, month, day] = formatted.split('-').map(Number);
  return { year, month, day, iso: formatted };
}

function formatDateStr(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toUtcDate(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function getPreviousMonthInfo(year, month) {
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return { year: prevYear, month: prevMonth };
}

async function seed() {
  const demoEmail = 'demo@sweety.com';
  const passwordHash = await bcrypt.hash('Sweety@123', 12);

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      name: 'Sweety Demo',
      passwordHash,
    },
    create: {
      name: 'Sweety Demo',
      email: demoEmail,
      passwordHash,
    },
  });

  const { year, month, day, iso: todayStr } = getTodayDateParts();
  const prev = getPreviousMonthInfo(year, month);

  const sampleReadings = [];

  // Today: 2 readings (allows testing adding remaining 2 slots on Dashboard)
  sampleReadings.push(
    { date: todayStr, slot: 'morning', value: 104 },
    { date: todayStr, slot: 'after_breakfast', value: 142 }
  );

  // Earlier in current month: a full day with all 4 slots filled (if day > 1)
  if (day > 1) {
    const fullDayInCurrentMonth = formatDateStr(year, month, Math.max(1, day - 1));
    sampleReadings.push(
      { date: fullDayInCurrentMonth, slot: 'morning', value: 108 },
      { date: fullDayInCurrentMonth, slot: 'after_breakfast', value: 152 },
      { date: fullDayInCurrentMonth, slot: 'after_lunch', value: 164 },
      { date: fullDayInCurrentMonth, slot: 'after_dinner', value: 132 }
    );
  }

  if (day > 2) {
    const earlierCurrentMonth = formatDateStr(year, month, 1);
    sampleReadings.push(
      { date: earlierCurrentMonth, slot: 'morning', value: 98 },
      { date: earlierCurrentMonth, slot: 'after_lunch', value: 148 }
    );
  }

  // Previous month: rich dataset across multiple dates for Monthly Report & Charts
  const prevDates = [
    // Date with all 4 slots filled
    { d: 2, slot: 'morning', value: 112 },
    { d: 2, slot: 'after_breakfast', value: 158 },
    { d: 2, slot: 'after_lunch', value: 171 },
    { d: 2, slot: 'after_dinner', value: 139 },
    // Date with 2 readings
    { d: 8, slot: 'morning', value: 101 },
    { d: 8, slot: 'after_dinner', value: 128 },
    // Additional dates for month trend
    { d: 14, slot: 'morning', value: 96 },
    { d: 14, slot: 'after_breakfast', value: 136 },
    { d: 14, slot: 'after_lunch', value: 149 },
    { d: 20, slot: 'morning', value: 105 },
    { d: 20, slot: 'after_dinner', value: 134 },
    { d: 26, slot: 'morning', value: 99 },
    { d: 26, slot: 'after_breakfast', value: 141 },
    { d: 26, slot: 'after_lunch', value: 155 },
    { d: 26, slot: 'after_dinner', value: 126 },
  ];

  for (const item of prevDates) {
    sampleReadings.push({
      date: formatDateStr(prev.year, prev.month, item.d),
      slot: item.slot,
      value: item.value,
    });
  }

  for (const entry of sampleReadings) {
    const readingDate = toUtcDate(entry.date);
    await prisma.reading.upsert({
      where: {
        userId_readingDate_slot: {
          userId: user.id,
          readingDate,
          slot: entry.slot,
        },
      },
      update: {
        value: entry.value,
      },
      create: {
        userId: user.id,
        readingDate,
        slot: entry.slot,
        value: entry.value,
      },
    });
  }

  console.log(`Seeded demo user (${user.email}) with ${sampleReadings.length} sample readings.`);
}

seed()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
