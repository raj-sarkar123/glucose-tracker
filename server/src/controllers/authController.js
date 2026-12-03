import { env } from '../config/env.js';
import { getUserProfile, loginUser, registerUser } from '../services/authService.js';
import { sendSuccess } from '../utils/response.js';
import { validateLogin, validateRegister } from '../validators/authValidator.js';

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  };
}

export async function register(req, res, next) {
  try {
    const validated = validateRegister(req.body);
    const user = await registerUser(validated);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'User registered successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const validated = validateLogin(req.body);
    const { token, user } = await loginUser(validated);

    res.cookie(env.COOKIE_NAME, token, getCookieOptions());

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged in successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function me(req, res, next) {
  try {
    const user = await getUserProfile(req.user.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Authenticated user retrieved successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(_req, res, next) {
  try {
    res.clearCookie(env.COOKIE_NAME, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
      path: '/',
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged out successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}
