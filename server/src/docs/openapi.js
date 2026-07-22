import swaggerJsdoc from 'swagger-jsdoc';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const openapiSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Reconciliation Platform API',
      version: '2.0.0',
      description: 'Customer reconciliation, mismatch resolution, and claims management API.',
    },
    components: {
      securitySchemes: {
        cookieAuth: { type: 'apiKey', in: 'cookie', name: 'rp_session' },
      },
    },
    security: [{ cookieAuth: [] }],
  },
  apis: [join(__dirname, '..', 'modules', '**', '*.routes.js')],
});
