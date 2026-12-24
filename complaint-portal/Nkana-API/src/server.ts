import { app } from './app';
import { config } from './config/env';

app.listen(config.PORT, config.HOST, (error) => {
  if (error) throw error;
  console.log(`API on http://${config.HOST}:${config.PORT}/api/v1`);
});
