import { AckPolicy, DeliverPolicy } from 'nats';
import { natsClient } from '../services/natsClient';
import { NotificationEngine } from '../services/notificationEngine';
import {
  NATS_SUBJECTS,
  UserRegisteredEvent,
  UserLoginAlertEvent,
  UserProfileUpdatedEvent,
} from '@microservices/shared';

export async function setupUserEventConsumer(): Promise<void> {
  const js = natsClient.getJetStream();
  const jsm = natsClient.getJetStreamManager();
  const jsonCodec = natsClient.jsonCodec;

  const streamName = NATS_SUBJECTS.STREAM_USER_EVENTS;
  const durableName = 'notification-consumer-group';

  console.log(`[Notification Service] Setting up JetStream Durable Consumer '${durableName}'...`);

  // Ensure Durable Consumer exists on NATS JetStream
  await jsm.consumers.add(streamName, {
    durable_name: durableName,
    ack_policy: AckPolicy.Explicit,
    deliver_policy: DeliverPolicy.All,
    filter_subject: 'user.events.>',
    max_deliver: 5, // Maximum 5 delivery attempts before Dead Lettering
  });

  const consumer = await js.consumers.get(streamName, durableName);
  console.log(`[Notification Service] Durable Consumer '${durableName}' connected and listening for events.`);

  const messages = await consumer.consume();

  (async () => {
    for await (const msg of messages) {
      try {
        const subject = msg.subject;
        console.log(`\n📬 [JetStream Consumer] Received event on subject: ${subject} (Delivery Count: ${msg.info.deliveryCount})`);

        switch (subject) {
          case NATS_SUBJECTS.EVENT_USER_REGISTERED: {
            const event = jsonCodec.decode(msg.data) as UserRegisteredEvent;
            await NotificationEngine.processWelcomeEmail(event);
            break;
          }

          case NATS_SUBJECTS.EVENT_USER_LOGIN_ALERT: {
            const event = jsonCodec.decode(msg.data) as UserLoginAlertEvent;
            await NotificationEngine.processLoginSecurityAlert(event);
            break;
          }

          case NATS_SUBJECTS.EVENT_USER_PROFILE_UPDATED: {
            const event = jsonCodec.decode(msg.data) as UserProfileUpdatedEvent;
            await NotificationEngine.processProfileUpdateNotice(event);
            break;
          }

          default:
            console.warn(`[JetStream Consumer] Unhandled event subject: ${subject}`);
        }

        // Acknowledge message processing to NATS JetStream broker
        msg.ack();
        console.log(`✅ [JetStream Consumer] Acknowledged message (Seq: ${msg.info.streamSequence})`);
      } catch (err) {
        console.error(`❌ [JetStream Consumer] Error processing event on subject '${msg.subject}':`, err);
        // NAK (Negative Acknowledge) causes JetStream to redeliver the message according to backoff rules
        msg.nak();
      }
    }
  })();
}
