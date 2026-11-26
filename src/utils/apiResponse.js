export const sendSuccess = (res, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    error: null,
  });
};

export const sendError = (
  res,
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  messageEn = 'An unexpected error occurred.',
  messageTe = 'ఊహించని లోపం సంభవించింది.'
) => {
  return res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code,
      messageEn,
      messageTe,
    },
  });
};
