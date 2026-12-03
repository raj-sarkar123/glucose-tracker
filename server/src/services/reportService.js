import prisma from '../config/prisma.js';
import { getMonthToDateRange, getPreviousMonthRange, parseDateOnlyToUtc } from '../utils/date.js';
import { SLOT_ORDER } from '../utils/slots.js';
import { formatReadingDto, sortReadingsBySlot } from './readingService.js';

async function calculateAggregateStatistics(userId, startDateUtc, endDateUtc) {
  const agg = await prisma.reading.aggregate({
    where: {
      userId,
      readingDate: {
        gte: startDateUtc,
        lte: endDateUtc,
      },
    },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { _all: true },
  });

  const totalReadings = agg._count._all;
  if (totalReadings === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      totalReadings: 0,
    };
  }

  return {
    highest: agg._max.value,
    lowest: agg._min.value,
    average: Math.round(Number(agg._avg.value) * 10) / 10,
    totalReadings,
  };
}

function sortReadingsChronologically(readings) {
  return [...readings].sort((a, b) => {
    if (a.readingDate !== b.readingDate) {
      return a.readingDate < b.readingDate ? -1 : 1;
    }
    return (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99);
  });
}

export async function getDailyReport(userId, dateStr) {
  const targetUtc = parseDateOnlyToUtc(dateStr);

  const [statistics, rawReadings] = await Promise.all([
    calculateAggregateStatistics(userId, targetUtc, targetUtc),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: targetUtc,
      },
    }),
  ]);

  const readings = sortReadingsBySlot(rawReadings.map(formatReadingDto));

  return {
    reportType: 'daily',
    startDate: dateStr,
    endDate: dateStr,
    statistics,
    readings,
  };
}

export async function getMonthToDateReport(userId, dateStr) {
  const { startDate, endDate } = getMonthToDateRange(dateStr);
  const startUtc = parseDateOnlyToUtc(startDate);
  const endUtc = parseDateOnlyToUtc(endDate);

  const [statistics, rawReadings] = await Promise.all([
    calculateAggregateStatistics(userId, startUtc, endUtc),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: {
          gte: startUtc,
          lte: endUtc,
        },
      },
      orderBy: [{ readingDate: 'asc' }],
    }),
  ]);

  const readings = sortReadingsChronologically(rawReadings.map(formatReadingDto));

  return {
    reportType: 'month-to-date',
    startDate,
    endDate,
    statistics,
    readings,
  };
}

export async function getMonthlyReport(userId, dateStr) {
  const { startDate, endDate } = getPreviousMonthRange(dateStr);
  const startUtc = parseDateOnlyToUtc(startDate);
  const endUtc = parseDateOnlyToUtc(endDate);

  const [statistics, rawReadings] = await Promise.all([
    calculateAggregateStatistics(userId, startUtc, endUtc),
    prisma.reading.findMany({
      where: {
        userId,
        readingDate: {
          gte: startUtc,
          lte: endUtc,
        },
      },
      orderBy: [{ readingDate: 'asc' }],
    }),
  ]);

  const readings = sortReadingsChronologically(rawReadings.map(formatReadingDto));

  return {
    reportType: 'monthly',
    startDate,
    endDate,
    statistics,
    readings,
  };
}
