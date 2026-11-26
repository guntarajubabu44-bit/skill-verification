const SENSITIVE_KEYS = [
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'aadhaar',
  'phone',
  'phoneEnc',
  'secret',
  'mfaSecret',
];

export const redactSensitiveData = (obj) => {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(redactSensitiveData);
  }

  const redacted = {};
  for (const [key, value] of Object.entries(obj)) {
    const isSensitive = SENSITIVE_KEYS.some((sensitiveKey) =>
      key.toLowerCase().includes(sensitiveKey.toLowerCase())
    );

    if (isSensitive) {
      redacted[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      redacted[key] = redactSensitiveData(value);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
};

export const logger = {
  info: (message, meta = {}) => {
    const logData = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      ...redactSensitiveData(meta),
    };
    console.log(JSON.stringify(logData));
  },
  warn: (message, meta = {}) => {
    const logData = {
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message,
      ...redactSensitiveData(meta),
    };
    console.warn(JSON.stringify(logData));
  },
  error: (message, meta = {}) => {
    const logData = {
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      message,
      ...redactSensitiveData(meta),
    };
    console.error(JSON.stringify(logData));
  },
  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV !== 'production') {
      const logData = {
        timestamp: new Date().toISOString(),
        level: 'DEBUG',
        message,
        ...redactSensitiveData(meta),
      };
      console.log(JSON.stringify(logData));
    }
  },
};
