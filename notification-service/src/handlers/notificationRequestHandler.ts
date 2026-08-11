import { natsClient } from '../services/natsClient';
import { notificationDb } from '../db/notificationLog';
import { NATS_SUBJECTS, NatsRPCRequest, NatsRPCResponse } from '@microservices/shared';

export function setupNotificationRequestHandlers(): void {
  const nc = natsClient.getConnection();
  const jsonCodec = natsClient.jsonCodec;

  console.log('[Notification Service] Setting up NATS RPC Request Handler for notifications...');

  nc.subscribe(NATS_SUBJECTS.NOTIFICATION_REQ_LIST, {
    callback: async (err, msg) => {
      if (err) return console.error('Subscription error on notification list:', err);
      try {
        const reqPayload = jsonCodec.decode(msg.data) as NatsRPCRequest;
        if (!reqPayload.userContext?.userId) {
          throw new Error('UNAUTHORIZED: User context required.');
        }

        const notifications = await notificationDb.getNotificationsForUser(reqPayload.userContext.userId);

        const response: NatsRPCResponse = {
          success: true,
          data: notifications,
        };
        msg.respond(jsonCodec.encode(response));
      } catch (error: any) {
        const response: NatsRPCResponse = {
          success: false,
          error: {
            code: 'NOTIFICATION_FETCH_FAILED',
            message: error.message || 'Failed to fetch notifications',
          },
        };
        msg.respond(jsonCodec.encode(response));
      }
    },
  });
}
