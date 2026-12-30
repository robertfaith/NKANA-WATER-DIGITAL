import { app } from './app';
import { config } from './config/env';
import { startJobs } from './lib/jobs';

app.listen(config.PORT, config.HOST, (error) => {
  if (error) throw error;
  console.log(`API on http://${config.HOST}:${config.PORT}/api/v1`);
  startJobs();
});
