import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import { formatUtcDateToString, parseDateOnlyToUtc } from '../utils/date.js';
import { getDuplicateSlotMessage, MAX_READINGS_PER_DAY, SLOT_ORDER } from '../utils/slots.js';

export function formatReadingDto(reading) {
  return {
    id: reading.id,
    userId: reading.userId,
    readingDate: formatUtcDateToString(reading.readingDate),
    slot: reading.slot,
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

export function sortReadingsBySlot(readings) {
  return [...readings].sort((a, b) => (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99));
}

async function lockUserRow(tx, userId) {
  await tx.$executeRaw`SELECT id FROM users WHERE id = CAST(${userId} AS uuid) FOR UPDATE`;
}

export async function createReading(userId, { readingDate, slot, value }) {
  const targetDate = parseDateOnlyToUtc(readingDate);

  try {
    const created = await prisma.$transaction(async (tx) => {
      await lockUserRow(tx, userId);

      const dailyCount = await tx.reading.count({
        where: {
          userId,
          readingDate: targetDate,
        },
      });

      if (dailyCount >= MAX_READINGS_PER_DAY) {
        throw new BadRequestError('You can add only 4 readings per day.');
      }

      const duplicate = await tx.reading.findFirst({
        where: {
          userId,
          readingDate: targetDate,
          slot,
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictError(getDuplicateSlotMessage(slot));
      }

      return tx.reading.create({
        data: {
          userId,
          readingDate: targetDate,
          slot,
          value,
        },
      });
    });

    return formatReadingDto(created);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(getDuplicateSlotMessage(slot));
    }
    throw error;
  }
}

export async function getReadings(userId, { date, startDate, endDate, slot, page, limit }) {
  const where = { userId };

  if (date) {
    where.readingDate = parseDateOnlyToUtc(date);
  } else if (startDate || endDate) {
    where.readingDate = {};
    if (startDate) where.readingDate.gte = parseDateOnlyToUtc(startDate);
    if (endDate) where.readingDate.lte = parseDateOnlyToUtc(endDate);
  }

  if (slot) {
    where.slot = slot;
  }

  const isPaginated = page !== undefined || limit !== undefined;
  const currentPage = page ?? 1;
  const pageSize = limit ?? 20;

  const [total, rawReadings] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      orderBy: [{ readingDate: 'desc' }, { createdAt: 'asc' }],
      ...(isPaginated ? { skip: (currentPage - 1) * pageSize, take: pageSize } : {}),
    }),
  ]);

  // Keep readings sorted by date desc, and within the same date by predefined slot order
  const formatted = rawReadings.map(formatReadingDto).sort((a, b) => {
    if (a.readingDate !== b.readingDate) {
      return a.readingDate > b.readingDate ? -1 : 1;
    }
    return (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99);
  });

  return {
    readings: formatted,
    pagination: isPaginated
      ? {
          page: currentPage,
          limit: pageSize,
          total,
          totalPages: Math.ceil(total / pageSize) || 1,
        }
      : null,
  };
}

export async function getReadingById(userId, readingId) {
  const reading = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
  });

  if (!reading) {
    throw new NotFoundError('Reading not found.');
  }

  return formatReadingDto(reading);
}

export async function updateReading(userId, readingId, { readingDate, slot, value }) {
  const targetDate = parseDateOnlyToUtc(readingDate);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await lockUserRow(tx, userId);

      const existing = await tx.reading.findFirst({
        where: {
          id: readingId,
          userId,
        },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundError('Reading not found.');
      }

      const otherCountOnTargetDate = await tx.reading.count({
        where: {
          userId,
          readingDate: targetDate,
          id: { not: readingId },
        },
      });

      if (otherCountOnTargetDate >= MAX_READINGS_PER_DAY) {
        throw new BadRequestError('You can add only 4 readings per day.');
      }

      const duplicate = await tx.reading.findFirst({
        where: {
          userId,
          readingDate: targetDate,
          slot,
          id: { not: readingId },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictError(getDuplicateSlotMessage(slot));
      }

      return tx.reading.update({
        where: { id: readingId },
        data: {
          readingDate: targetDate,
          slot,
          value,
        },
      });
    });

    return formatReadingDto(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(getDuplicateSlotMessage(slot));
    }
    throw error;
  }
}

export async function deleteReading(userId, readingId) {
  const result = await prisma.reading.deleteMany({
    where: {
      id: readingId,
      userId,
    },
  });

  if (result.count === 0) {
    throw new NotFoundError('Reading not found.');
  }
}
