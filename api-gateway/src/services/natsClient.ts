import { connect, NatsConnection, JSONCodec } from 'nats';
import { ENV } from '../config/env';

export class NatsClient {
  private static instance: NatsClient;
  private nc: NatsConnection | null = null;
  private jsonCodec = JSONCodec();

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
        name: 'api-gateway',
        reconnect: true,
        maxReconnectAttempts: 10,
        reconnectTimeWait: 2000,
      });

      console.log(`[API Gateway] Connected to NATS broker at ${ENV.NATS_URL}`);
      return this.nc;
    } catch (error) {
      console.error(`[API Gateway] NATS Connection error:`, error);
      throw error;
    }
  }

  public getConnection(): NatsConnection {
    if (!this.nc) {
      throw new Error('[API Gateway] NATS connection not initialized');
    }
    return this.nc;
  }

  public async request<TRequest, TResponse>(
    subject: string,
    payload: TRequest,
    timeoutMs: number = 5000
  ): Promise<TResponse> {
    const nc = this.getConnection();
    const encodedPayload = this.jsonCodec.encode(payload);

    try {
      const msg = await nc.request(subject, encodedPayload, { timeout: timeoutMs });
      const decodedResponse = this.jsonCodec.decode(msg.data) as TResponse;
      return decodedResponse;
    } catch (err: any) {
      console.error(`[API Gateway] NATS request timeout/error on subject '${subject}':`, err.message);
      throw new Error(`Service request failed on subject [${subject}]: ${err.message}`);
    }
  }

  public async close(): Promise<void> {
    if (this.nc) {
      await this.nc.drain();
      await this.nc.close();
      this.nc = null;
      console.log('[API Gateway] NATS connection closed.');
    }
  }
}

export const natsClient = NatsClient.getInstance();
