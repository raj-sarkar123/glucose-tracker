import {
  createReading,
  deleteReading,
  getReadingById,
  getReadings,
  updateReading,
} from '../services/readingService.js';
import { sendSuccess } from '../utils/response.js';
import {
  validateReadingFilters,
  validateReadingPayload,
  validateUuidParam,
} from '../validators/readingValidator.js';

export async function addReading(req, res, next) {
  try {
    const payload = validateReadingPayload(req.body);
    const reading = await createReading(req.user.id, payload);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Reading added successfully.',
      data: { reading },
    });
  } catch (error) {
    next(error);
  }
}

export async function listReadings(req, res, next) {
  try {
    const filters = validateReadingFilters(req.query);
    const result = await getReadings(req.user.id, filters);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Readings retrieved successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSingleReading(req, res, next) {
  try {
    const id = validateUuidParam(req.params.id, 'readingId');
    const reading = await getReadingById(req.user.id, id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading retrieved successfully.',
      data: { reading },
    });
  } catch (error) {
    next(error);
  }
}

export async function editReading(req, res, next) {
  try {
    const id = validateUuidParam(req.params.id, 'readingId');
    const payload = validateReadingPayload(req.body);
    const reading = await updateReading(req.user.id, id, payload);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading updated successfully.',
      data: { reading },
    });
  } catch (error) {
    next(error);
  }
}

export async function removeReading(req, res, next) {
  try {
    const id = validateUuidParam(req.params.id, 'readingId');
    await deleteReading(req.user.id, id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Reading deleted successfully.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}
