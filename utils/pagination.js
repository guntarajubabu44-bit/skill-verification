/**
 * Parse pagination query parameters and compute metadata
 *
 * @param {Object} query - Request query object (e.g. req.query)
 * @param {Object} [options]
 * @param {number} [options.defaultLimit=10] - Default limit if not provided
 * @param {number} [options.maxLimit=100] - Hard cap on page limit
 * @param {string} [options.defaultSort='-createdAt'] - Default sorting rule
 * @returns {Object} { page, limit, skip, sort, getMeta }
 */
export const paginate = (query = {}, options = {}) => {
  const defaultLimit = options.defaultLimit || 10;
  const maxLimit = options.maxLimit || 100;
  const defaultSort = options.defaultSort || '-createdAt';

  // Parse page
  const parsedPage = parseInt(query.page, 10);
  const page = !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  // Parse limit
  const parsedLimit = parseInt(query.limit, 10);
  let limit = !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : defaultLimit;
  if (limit > maxLimit) {
    limit = maxLimit;
  }

  // Calculate skip offset
  const skip = (page - 1) * limit;

  // Normalize sort string
  const sort = typeof query.sort === 'string' && query.sort.trim().length > 0
    ? query.sort.trim()
    : defaultSort;

  /**
   * Helper to build pagination metadata from total count
   * @param {number} totalDocs
   * @returns {Object} Pagination metadata
   */
  const getMeta = (totalDocs = 0) => {
    const totalPages = Math.ceil(totalDocs / limit) || 1;
    const hasPrevPage = page > 1;
    const hasNextPage = page < totalPages;

    return {
      totalDocs,
      totalPages,
      currentPage: page,
      limit,
      hasPrevPage,
      hasNextPage,
      prevPage: hasPrevPage ? page - 1 : null,
      nextPage: hasNextPage ? page + 1 : null,
    };
  };

  return {
    page,
    limit,
    skip,
    sort,
    getMeta,
  };
};

export default paginate;
