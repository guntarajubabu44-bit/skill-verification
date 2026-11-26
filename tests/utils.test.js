import { jest, describe, it, expect } from '@jest/globals';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';
import { apiResponse } from '../utils/apiResponse.js';

describe('Utility Modules', () => {
  describe('AppError', () => {
    it('should create an operational error with status fail for 4xx', () => {
      const err = new AppError('Not Found', 404);
      expect(err.message).toBe('Not Found');
      expect(err.statusCode).toBe(404);
      expect(err.status).toBe('fail');
      expect(err.isOperational).toBe(true);
    });

    it('should create an operational error with status error for 5xx', () => {
      const err = new AppError('Server Error', 500);
      expect(err.statusCode).toBe(500);
      expect(err.status).toBe('error');
    });
  });

  describe('Pagination Helper', () => {
    it('should apply defaults when query parameters are empty', () => {
      const { page, limit, skip, sort, getMeta } = paginate({});
      expect(page).toBe(1);
      expect(limit).toBe(10);
      expect(skip).toBe(0);
      expect(sort).toBe('-createdAt');

      const meta = getMeta(45);
      expect(meta.totalDocs).toBe(45);
      expect(meta.totalPages).toBe(5);
      expect(meta.currentPage).toBe(1);
      expect(meta.hasPrevPage).toBe(false);
      expect(meta.hasNextPage).toBe(true);
      expect(meta.nextPage).toBe(2);
    });

    it('should respect custom page, limit, and sort parameters', () => {
      const { page, limit, skip, sort, getMeta } = paginate({
        page: '3',
        limit: '20',
        sort: 'name',
      });
      expect(page).toBe(3);
      expect(limit).toBe(20);
      expect(skip).toBe(40);
      expect(sort).toBe('name');

      const meta = getMeta(50);
      expect(meta.totalPages).toBe(3);
      expect(meta.currentPage).toBe(3);
      expect(meta.hasPrevPage).toBe(true);
      expect(meta.hasNextPage).toBe(false);
      expect(meta.prevPage).toBe(2);
    });

    it('should cap limit at maxLimit', () => {
      const { limit } = paginate({ limit: '500' }, { maxLimit: 50 });
      expect(limit).toBe(50);
    });
  });

  describe('apiResponse', () => {
    const mockRes = () => {
      const res = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);
      return res;
    };

    it('should format standard success response', () => {
      const res = mockRes();
      apiResponse.success(res, {
        statusCode: 201,
        message: 'Created',
        data: { id: 1 },
      });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Created',
        data: { id: 1 },
      });
    });

    it('should format standard error response', () => {
      const res = mockRes();
      apiResponse.error(res, {
        statusCode: 400,
        message: 'Bad Request',
        error: { issue: 'invalid' },
      });

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Bad Request',
        error: { issue: 'invalid' },
      });
    });
  });
});
