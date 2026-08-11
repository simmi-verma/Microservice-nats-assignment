import { natsClient } from '../services/natsClient';
import { UserService } from '../services/userService';
import {
  NATS_SUBJECTS,
  NatsRPCRequest,
  NatsRPCResponse,
  RegisterUserPayload,
  LoginUserPayload,
} from '@microservices/shared';

export function setupNatsRequestHandlers(): void {
  const nc = natsClient.getConnection();
  const jsonCodec = natsClient.jsonCodec;

  console.log('[User Service] Setting up NATS Request-Reply RPC handlers...');

  // 1. Register Handler
  nc.subscribe(NATS_SUBJECTS.USER_REQ_REGISTER, {
    callback: async (err, msg) => {
      if (err) return console.error('Subscription error on register:', err);
      try {
        const reqPayload = jsonCodec.decode(msg.data) as NatsRPCRequest<RegisterUserPayload>;
        const result = await UserService.register(reqPayload.payload);

        const response: NatsRPCResponse = {
          success: true,
          data: result,
        };
        msg.respond(jsonCodec.encode(response));
      } catch (error: any) {
        const response: NatsRPCResponse = {
          success: false,
          error: {
            code: error.message?.startsWith('USER_EXISTS') ? 'USER_EXISTS' : 'REGISTRATION_FAILED',
            message: error.message || 'Registration failed',
          },
        };
        msg.respond(jsonCodec.encode(response));
      }
    },
  });

  // 2. Login Handler
  nc.subscribe(NATS_SUBJECTS.USER_REQ_LOGIN, {
    callback: async (err, msg) => {
      if (err) return console.error('Subscription error on login:', err);
      try {
        const reqPayload = jsonCodec.decode(msg.data) as NatsRPCRequest<LoginUserPayload>;
        const result = await UserService.login(reqPayload.payload);

        const response: NatsRPCResponse = {
          success: true,
          data: result,
        };
        msg.respond(jsonCodec.encode(response));
      } catch (error: any) {
        const response: NatsRPCResponse = {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: error.message || 'Login failed',
          },
        };
        msg.respond(jsonCodec.encode(response));
      }
    },
  });

  // 3. Profile Handler
  nc.subscribe(NATS_SUBJECTS.USER_REQ_PROFILE, {
    callback: async (err, msg) => {
      if (err) return console.error('Subscription error on profile:', err);
      try {
        const reqPayload = jsonCodec.decode(msg.data) as NatsRPCRequest;
        if (!reqPayload.userContext?.userId) {
          throw new Error('UNAUTHORIZED: User context missing in request.');
        }

        const result = await UserService.getProfile(reqPayload.userContext.userId);

        const response: NatsRPCResponse = {
          success: true,
          data: result,
        };
        msg.respond(jsonCodec.encode(response));
      } catch (error: any) {
        const response: NatsRPCResponse = {
          success: false,
          error: {
            code: 'PROFILE_FETCH_FAILED',
            message: error.message || 'Failed to fetch profile',
          },
        };
        msg.respond(jsonCodec.encode(response));
      }
    },
  });

  // 4. Update Profile Handler
  nc.subscribe(NATS_SUBJECTS.USER_REQ_UPDATE, {
    callback: async (err, msg) => {
      if (err) return console.error('Subscription error on profile update:', err);
      try {
        const reqPayload = jsonCodec.decode(msg.data) as NatsRPCRequest;
        if (!reqPayload.userContext?.userId) {
          throw new Error('UNAUTHORIZED: User context missing in request.');
        }

        const result = await UserService.updateProfile(
          reqPayload.userContext.userId,
          reqPayload.payload
        );

        const response: NatsRPCResponse = {
          success: true,
          data: result,
        };
        msg.respond(jsonCodec.encode(response));
      } catch (error: any) {
        const response: NatsRPCResponse = {
          success: false,
          error: {
            code: 'PROFILE_UPDATE_FAILED',
            message: error.message || 'Failed to update profile',
          },
        };
        msg.respond(jsonCodec.encode(response));
      }
    },
  });

  console.log('[User Service] NATS RPC handlers active.');
}
