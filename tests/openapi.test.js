import { openApiSpec } from '../docs/openapi.js';
import endpointManifest from '../docs/endpointManifest.js';

describe('OpenAPI inventory', () => {
  it('documents every registered business route operation', () => {
    for (const endpoint of endpointManifest) {
      const path = endpoint.server ? endpoint.path.replace('/api/v1', '') : endpoint.path.replace('/api/v1', '');
      expect(openApiSpec.paths[path]?.[endpoint.method]).toBeDefined();
    }
  });

  it('declares Bearer JWT and employer API-key security schemes', () => {
    expect(openApiSpec.openapi).toBe('3.0.3');
    expect(openApiSpec.components.securitySchemes.BearerJWT.scheme).toBe('bearer');
    expect(openApiSpec.components.securitySchemes.EmployerApiKey).toMatchObject({ type: 'apiKey', in: 'header', name: 'x-api-key' });
  });
});
