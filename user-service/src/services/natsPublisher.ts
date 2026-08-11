import { natsClient } from './natsClient';
import {
  NATS_SUBJECTS,
  UserRegisteredEvent,
  UserLoginAlertEvent,
  UserProfileUpdatedEvent,
} from '@microservices/shared';

export class NatsPublisher {
  public static async publishUserRegistered(event: UserRegisteredEvent): Promise<void> {
    try {
      const js = natsClient.getJetStream();
      const payload = natsClient.jsonCodec.encode(event);
      const pubAck = await js.publish(NATS_SUBJECTS.EVENT_USER_REGISTERED, payload);
      console.log(`[NATS Publisher] Event '${NATS_SUBJECTS.EVENT_USER_REGISTERED}' published (Seq: ${pubAck.seq}, Stream: ${pubAck.stream})`);
    } catch (error) {
      console.error(`[NATS Publisher] Failed to publish ${NATS_SUBJECTS.EVENT_USER_REGISTERED}:`, error);
    }
  }

  public static async publishUserLoginAlert(event: UserLoginAlertEvent): Promise<void> {
    try {
      const js = natsClient.getJetStream();
      const payload = natsClient.jsonCodec.encode(event);
      const pubAck = await js.publish(NATS_SUBJECTS.EVENT_USER_LOGIN_ALERT, payload);
      console.log(`[NATS Publisher] Event '${NATS_SUBJECTS.EVENT_USER_LOGIN_ALERT}' published (Seq: ${pubAck.seq})`);
    } catch (error) {
      console.error(`[NATS Publisher] Failed to publish ${NATS_SUBJECTS.EVENT_USER_LOGIN_ALERT}:`, error);
    }
  }

  public static async publishUserProfileUpdated(event: UserProfileUpdatedEvent): Promise<void> {
    try {
      const js = natsClient.getJetStream();
      const payload = natsClient.jsonCodec.encode(event);
      const pubAck = await js.publish(NATS_SUBJECTS.EVENT_USER_PROFILE_UPDATED, payload);
      console.log(`[NATS Publisher] Event '${NATS_SUBJECTS.EVENT_USER_PROFILE_UPDATED}' published (Seq: ${pubAck.seq})`);
    } catch (error) {
      console.error(`[NATS Publisher] Failed to publish ${NATS_SUBJECTS.EVENT_USER_PROFILE_UPDATED}:`, error);
    }
  }
}
