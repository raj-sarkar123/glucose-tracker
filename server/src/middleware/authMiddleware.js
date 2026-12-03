import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import prisma from '../config/prisma.js';
import { UnauthorizedError } from '../utils/errors.js';

export async function authenticate(req, _res, next) {
  try {
    let token = req.cookies?.[env.COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new UnauthorizedError('Authentication required. Please log in.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new UnauthorizedError('Invalid or expired session. Please log in again.');
    }

    const userId = decoded?.sub;
    if (!userId) {
      throw new UnauthorizedError('Invalid authentication token.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('Authenticated user no longer exists.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
