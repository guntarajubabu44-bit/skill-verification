import request from 'supertest';
import app from '../app.js';
import endpointManifest from '../docs/endpointManifest.js';
import { User } from '../models/user.model.js';
import { signAccessToken } from '../services/token.service.js';

const requestFor = (method, path) => {
  const operation = request(app)[method](path);
  if (['post', 'put', 'patch', 'delete'].includes(method)) operation.send({});
  return operation;
};
const privateEndpoints = endpointManifest.filter((entry) => ['jwt', 'roles'].includes(entry.access));
const apiKeyEndpoints = endpointManifest.filter((entry) => entry.access === 'apiKey');
const resolvedPath = (path) => path.replace(/\{[^}]+\}/g, '507f1f77bcf86cd799439011');

describe('registered route authentication and RBAC matrix', () => {
  it.each(privateEndpoints)('$method $path rejects an unauthenticated request', async ({ method, path }) => {
    const result = await requestFor(method, resolvedPath(path));
    expect(result.status).toBe(401);
    expect(result.body.success).toBe(false);
  });

  it.each(privateEndpoints.filter((entry) => entry.access === 'roles'))('$method $path rejects a JWT role outside its allow-list', async ({ method, path, roles }) => {
    const role = ['learner', 'verifier', 'employer', 'admin'].find((candidate) => !roles.includes(candidate));
    expect(role).toBeDefined();
    const user = await User.create({ name: 'RBAC Matrix', email: `rbac-${Date.now()}-${Math.random()}@example.test`, passwordHash: 'not-used', role, isActive: true });
    const token = signAccessToken(user);
    const result = await requestFor(method, resolvedPath(path)).set('Authorization', `Bearer ${token}`);
    expect(result.status).toBe(403);
    expect(result.body.success).toBe(false);
  });

  it.each(apiKeyEndpoints)('$method $path rejects a missing API key', async ({ method, path }) => {
    const result = await requestFor(method, resolvedPath(path));
    expect(result.status).toBe(401);
    expect(result.body.success).toBe(false);
  });
});
