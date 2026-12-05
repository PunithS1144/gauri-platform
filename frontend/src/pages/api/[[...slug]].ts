import type { NextApiRequest, NextApiResponse } from 'next';
import { getExpressApp } from '../../../backend-dist/app.js';

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const app = await getExpressApp();
  return app(req as never, res as never);
}
