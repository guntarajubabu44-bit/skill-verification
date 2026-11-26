/**
 * Structured Application Logger
 */
const isTest = process.env.NODE_ENV === 'test';

const formatArgs = (args) => args.map((arg) => arg instanceof Error ? { name: arg.name, message: arg.message } : arg);
const write = (level, args, method) => {
  if (isTest || (level === 'debug' && process.env.NODE_ENV === 'production')) return;
  const values = formatArgs(args);
  const last = values.at(-1);
  const record = {
    timestamp: new Date().toISOString(), level,
    message: typeof values[0] === 'string' ? values[0] : 'application.event',
    ...(typeof last === 'object' && last !== null && !(last instanceof Error) ? last : {}),
    ...(values.length > 1 ? { details: values.slice(1, typeof last === 'object' && last !== null ? -1 : undefined) } : {}),
  };
  console[method](JSON.stringify(record));
};

export const logger = {
  info: (...args) => write('info', args, 'log'),
  warn: (...args) => write('warn', args, 'warn'),
  error: (...args) => write('error', args, 'error'),
  debug: (...args) => write('debug', args, 'debug'),
};

export default logger;
