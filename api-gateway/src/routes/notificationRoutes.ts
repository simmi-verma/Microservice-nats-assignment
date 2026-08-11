import { Router, Response } from 'express';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth';
import { natsClient } from '../services/natsClient';
import { NATS_SUBJECTS, NatsRPCRequest, NatsRPCResponse, NotificationItem } from '@microservices/shared';

export const notificationRouter = Router();

notificationRouter.use(authenticateJWT);

notificationRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const natsPayload: NatsRPCRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      payload: {},
      userContext: req.userContext,
    };

    const response = await natsClient.request<NatsRPCRequest, NatsRPCResponse<NotificationItem[]>>(
      NATS_SUBJECTS.NOTIFICATION_REQ_LIST,
      natsPayload
    );

    if (!response.success) {
      return res.status(400).json(response);
    }

    return res.status(200).json(response);
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'GATEWAY_ERROR',
        message: error.message || 'An error occurred while fetching notifications',
      },
    });
  }
});
