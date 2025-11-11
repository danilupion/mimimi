import 'dotenv/config';

import { createApp } from './app.js';

const start = async () => {
  const { app, env } = await createApp();

  try {
    const address = await app.listen({ port: env.port, host: env.host });
    app.log.info(`API listening on ${address}`);
  } catch (error) {
    app.log.error(error, 'Unable to start server');
    process.exitCode = 1;
  }
};

void start();
