import { connect, NatsConnection, JetStreamClient, JetStreamManager, JSONCodec } from 'nats';
import { ENV } from '../config/env';

export class NatsClient {
  private static instance: NatsClient;
  private nc: NatsConnection | null = null;
  private js: JetStreamClient | null = null;
  private jsm: JetStreamManager | null = null;
  public jsonCodec = JSONCodec();

  private constructor() {}

  public static getInstance(): NatsClient {
    if (!NatsClient.instance) {
      NatsClient.instance = new NatsClient();
    }
    return NatsClient.instance;
  }

  public async connect(): Promise<NatsConnection> {
    if (this.nc) return this.nc;

    try {
      this.nc = await connect({
        servers: ENV.NATS_URL,
        token: ENV.NATS_AUTH_TOKEN,
        name: 'notification-service',
        reconnect: true,
        maxReconnectAttempts: 10,
        reconnectTimeWait: 2000,
      });

      console.log(`[Notification Service] Connected to NATS broker at ${ENV.NATS_URL}`);

      this.js = this.nc.jetstream();
      this.jsm = await this.nc.jetstreamManager();

      return this.nc;
    } catch (error) {
      console.error(`[Notification Service] NATS Connection error:`, error);
      throw error;
    }
  }

  public getConnection(): NatsConnection {
    if (!this.nc) {
      throw new Error('[Notification Service] NATS connection not initialized');
    }
    return this.nc;
  }

  public getJetStream(): JetStreamClient {
    if (!this.js) {
      throw new Error('[Notification Service] JetStream client not initialized');
    }
    return this.js;
  }

  public getJetStreamManager(): JetStreamManager {
    if (!this.jsm) {
      throw new Error('[Notification Service] JetStream Manager not initialized');
    }
    return this.jsm;
  }

  public async close(): Promise<void> {
    if (this.nc) {
      await this.nc.drain();
      await this.nc.close();
      this.nc = null;
      console.log('[Notification Service] NATS connection closed.');
    }
  }
}

export const natsClient = NatsClient.getInstance();
