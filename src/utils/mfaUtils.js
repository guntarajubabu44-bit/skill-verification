import crypto from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const base32Decode = (str) => {
  const cleaned = str.toUpperCase().replace(/=+$/, '');
  let bits = '';
  for (let i = 0; i < cleaned.length; i++) {
    const val = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (val === -1) {
      throw new Error(`Invalid base32 character: ${cleaned[i]}`);
    }
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  return Buffer.from(bytes);
};

const base32Encode = (buffer) => {
  let bits = '';
  for (let i = 0; i < buffer.length; i++) {
    bits += buffer[i].toString(2).padStart(8, '0');
  }
  let encoded = '';
  for (let i = 0; i < bits.length; i += 5) {
    let chunk = bits.substring(i, i + 5);
    if (chunk.length < 5) chunk = chunk.padEnd(5, '0');
    encoded += BASE32_ALPHABET[parseInt(chunk, 2)];
  }
  return encoded;
};

export const generateMfaSecret = (length = 20) => {
  return base32Encode(crypto.randomBytes(length));
};

export const generateMfaUri = (email, secret, issuer = 'AarogyaDrishti') => {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
};

export const generateMfaToken = (secret, time = Date.now(), step = 30) => {
  const counter = Math.floor(time / 1000 / step);
  const buf = Buffer.alloc(8);
  buf.writeBigInt64BE(BigInt(counter), 0);
  const key = base32Decode(secret);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000;
  return code.toString().padStart(6, '0');
};

export const verifyMfaToken = (token, secret, window = 1, step = 30) => {
  if (!token || !secret || typeof token !== 'string' || token.length !== 6) {
    return false;
  }
  try {
    const now = Date.now();
    for (let i = -window; i <= window; i++) {
      const code = generateMfaToken(secret, now + i * step * 1000, step);
      if (code === token) {
        return true;
      }
    }
    return false;
  } catch (err) {
    return false;
  }
};
