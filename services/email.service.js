import net from 'node:net';
import tls from 'node:tls';
import { env } from '../config/env.js';

const waitForResponse = (socket, write) => new Promise((resolve, reject) => {
  let buffer = '';
  const timeout = setTimeout(() => finish(new Error('SMTP server response timed out.')), 15000);
  const cleanup = () => { clearTimeout(timeout); socket.off('data', onData); socket.off('error', onError); };
  const finish = (error, response) => { cleanup(); error ? reject(error) : resolve(response); };
  const onError = (error) => finish(error);
  const onData = (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split(/\r?\n/).filter(Boolean);
    const last = lines.at(-1);
    if (last && /^\d{3} /.test(last)) finish(null, { code: Number(last.slice(0, 3)), text: lines.join('\n') });
  };
  socket.on('data', onData);
  socket.once('error', onError);
  if (write !== undefined) socket.write(`${write}\r\n`);
});

const expect = async (socket, command, allowed) => {
  const response = await waitForResponse(socket, command);
  if (!allowed.includes(response.code)) throw new Error(`SMTP command rejected (${response.code}): ${response.text.slice(-500)}`);
  return response;
};
const safeHeader = (value, name) => {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) throw new Error(`Invalid ${name} header.`);
  return value;
};

export const sendSmtpEmail = async ({ to, subject, text }) => {
  safeHeader(to, 'recipient'); safeHeader(subject, 'subject');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error('Recipient email address is invalid.');
  const from = env.SMTP_FROM.match(/<([^>]+)>/)?.[1] || env.SMTP_FROM;
  safeHeader(from, 'sender');
  const secure = Number(env.SMTP_PORT) === 465;
  let socket = secure
    ? tls.connect({ host: env.SMTP_HOST, port: env.SMTP_PORT, servername: env.SMTP_HOST, rejectUnauthorized: true })
    : net.connect({ host: env.SMTP_HOST, port: env.SMTP_PORT });
  const connected = new Promise((resolve, reject) => {
    const event = secure ? 'secureConnect' : 'connect';
    socket.once(event, resolve); socket.once('error', reject);
  });
  await connected;
  try {
    const greeting = await waitForResponse(socket);
    if (greeting.code !== 220) throw new Error(`SMTP greeting failed (${greeting.code}).`);
    await expect(socket, `EHLO ${process.env.HOSTNAME || 'skill-verification'}`, [250]);
    if (!secure) {
      await expect(socket, 'STARTTLS', [220]);
      socket = tls.connect({ socket, servername: env.SMTP_HOST, rejectUnauthorized: true });
      await new Promise((resolve, reject) => { socket.once('secureConnect', resolve); socket.once('error', reject); });
      await expect(socket, `EHLO ${process.env.HOSTNAME || 'skill-verification'}`, [250]);
    }
    if (env.SMTP_USER) {
      await expect(socket, 'AUTH LOGIN', [334]);
      await expect(socket, Buffer.from(env.SMTP_USER).toString('base64'), [334]);
      await expect(socket, Buffer.from(env.SMTP_PASS).toString('base64'), [235]);
    }
    await expect(socket, `MAIL FROM:<${from}>`, [250]);
    await expect(socket, `RCPT TO:<${to}>`, [250, 251]);
    await expect(socket, 'DATA', [354]);
    const senderHeader = safeHeader(env.SMTP_FROM, 'sender');
    const body = String(text || '').replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
    const data = `From: ${senderHeader}\r\nTo: ${to}\r\nSubject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n${body}\r\n.`;
    await expect(socket, data, [250]);
    await expect(socket, 'QUIT', [221]);
  } finally { socket.end(); }
};
export default { sendSmtpEmail };
