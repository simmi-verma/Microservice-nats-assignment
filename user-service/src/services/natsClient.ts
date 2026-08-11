import { connect, NatsConnection, JetStreamClient, JetStreamManager, JSONCodec, RetentionPolicy, StorageType } from 'nats';
import { ENV } from '../config/env';
import { NATS_SUBJECTS } from '@microservices/shared';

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
        name: 'user-service',
        reconnect: true,
        maxReconnectAttempts: 10,
        reconnectTimeWait: 2000,
      });

      console.log(`[User Service] Connected to NATS broker at ${ENV.NATS_URL}`);

      this.js = this.nc.jetstream();
      this.jsm = await this.nc.jetstreamManager();

      await this.ensureJetStreamStreams();

      return this.nc;
    } catch (error) {
      console.error(`[User Service] NATS Connection error:`, error);
      throw error;
    }
  }

  private async ensureJetStreamStreams(): Promise<void> {
    if (!this.jsm) return;

    try {
      const streamName = NATS_SUBJECTS.STREAM_USER_EVENTS;
      const streamSubjects = ['user.events.>'];

      const streams = await this.jsm.streams.list().next();
      const exists = streams.some((s) => s.config.name === streamName);

      if (!exists) {
        await this.jsm.streams.add({
          name: streamName,
          subjects: streamSubjects,
          retention: RetentionPolicy.Limits,
          max_bytes: 1024 * 1024 * 100, // 100 MB max stream size
          storage: StorageType.File,
        });
        console.log(`[User Service] JetStream Stream '${streamName}' created successfully.`);
      } else {
        console.log(`[User Service] JetStream Stream '${streamName}' already exists.`);
      }
    } catch (err) {
      console.error('[User Service] Failed to initialize JetStream Stream:', err);
    }
  }

  public getConnection(): NatsConnection {
    if (!this.nc) {
      throw new Error('[User Service] NATS connection not initialized');
    }
    return this.nc;
  }

  public getJetStream(): JetStreamClient {
    if (!this.js) {
      throw new Error('[User Service] JetStream client not initialized');
    }
    return this.js;
  }

  public async close(): Promise<void> {
    if (this.nc) {
      await this.nc.drain();
      await this.nc.close();
      this.nc = null;
      console.log('[User Service] NATS connection closed.');
    }
  }
}

export const natsClient = NatsClient.getInstance();
