import { notificationDb } from './db/notificationLog';
import { natsClient } from './services/natsClient';
import { setupUserEventConsumer } from './consumers/userEventConsumer';
import { setupNotificationRequestHandlers } from './handlers/notificationRequestHandler';

async function startService() {
  try {
    console.log('[Notification Service] Starting microservice...');

    // Initialize SQLite Audit DB
    await notificationDb.init();

    // Connect to NATS Broker
    await natsClient.connect();

    // Setup JetStream Event Consumer Group
    await setupUserEventConsumer();

    // Setup NATS RPC Request Handler for API Gateway queries
    setupNotificationRequestHandlers();

    console.log('✅ [Notification Service] Ready and listening for JetStream events & RPC requests.');
  } catch (error) {
    console.error('Fatal error starting Notification Service:', error);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  console.log('\nShutting down Notification Service...');
  await natsClient.close();
  await notificationDb.close();
  process.exit(0);
});

startService();
