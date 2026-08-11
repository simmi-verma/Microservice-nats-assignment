import { db } from './db/database';
import { natsClient } from './services/natsClient';
import { setupNatsRequestHandlers } from './handlers/requestHandlers';

async function startService() {
  try {
    console.log('[User Service] Starting microservice...');
    
    // Initialize SQLite Database
    await db.init();

    // Connect to NATS & initialize JetStream streams
    await natsClient.connect();

    // Register NATS RPC Request Handlers
    setupNatsRequestHandlers();

    console.log('✅ [User Service] Ready and listening for NATS RPC requests & events.');
  } catch (error) {
    console.error('Fatal error starting User Service:', error);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  console.log('\nShutting down User Service...');
  await natsClient.close();
  await db.close();
  process.exit(0);
});

startService();
