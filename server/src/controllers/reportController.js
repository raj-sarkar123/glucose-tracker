import { getDailyReport, getMonthlyReport, getMonthToDateReport } from '../services/reportService.js';
import { sendSuccess } from '../utils/response.js';
import { validateReportDateQuery } from '../validators/reportValidator.js';

export async function dailyReport(req, res, next) {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getDailyReport(req.user.id, dateStr);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Daily report retrieved successfully.',
      data: report,
    });
  } catch (error) {
    next(error);
  }
}

export async function monthToDateReport(req, res, next) {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getMonthToDateReport(req.user.id, dateStr);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Month-to-date report retrieved successfully.',
      data: report,
    });
  } catch (error) {
    next(error);
  }
}

export async function monthlyReport(req, res, next) {
  try {
    const dateStr = validateReportDateQuery(req.query);
    const report = await getMonthlyReport(req.user.id, dateStr);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Monthly report retrieved successfully.',
      data: report,
    });
  } catch (error) {
    next(error);
  }
}
