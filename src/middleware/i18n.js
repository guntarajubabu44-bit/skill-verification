/**
 * Internationalization (i18n) Middleware
 * Resolves client language preference from user profile, query param, or Accept-Language header.
 */
export const i18nMiddleware = (req, res, next) => {
  let lang = 'en';

  const queryLang = req.query.lang;
  const userLang = req.user?.preferredLanguage;
  const acceptLang = req.headers['accept-language'];

  if (queryLang && ['te', 'en'].includes(queryLang.toLowerCase())) {
    lang = queryLang.toLowerCase();
  } else if (userLang && ['te', 'en'].includes(userLang.toLowerCase())) {
    lang = userLang.toLowerCase();
  } else if (acceptLang) {
    if (acceptLang.toLowerCase().includes('te')) {
      lang = 'te';
    }
  }

  req.language = lang;
  res.setHeader('Content-Language', lang);
  next();
};
