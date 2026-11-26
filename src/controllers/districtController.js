import * as districtService from '../services/districtService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getDistrictDashboardHandler = async (req, res, next) => {
  try {
    const { mandal, phc, village, startDate, endDate, suppress } = req.query;
    const shouldSuppress = suppress !== 'false';

    const aggregates = await districtService.getDistrictAggregates({
      mandal,
      phc,
      village,
      startDate,
      endDate,
      suppress: shouldSuppress,
    });

    return sendSuccess(res, aggregates, 200);
  } catch (error) {
    next(error);
  }
};

export const exportDistrictCsvHandler = async (req, res, next) => {
  try {
    const csvContent = await districtService.exportDistrictAggregatesCsv(req.query);
    const filename = `district-aggregates-${Date.now()}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
