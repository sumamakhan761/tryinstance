import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import * as crypto from 'crypto';

export const SUPPORTED_WEBHOOK_EVENTS = [
  'contact.info_captured',
  'message.received',
  'lead.qualified',
  'post.scheduled',
  'post.published',
  'automation.triggered',
  'conversation.assigned',
  'bio_link.lead_captured',
] as const;

export type WebhookEventName = (typeof SUPPORTED_WEBHOOK_EVENTS)[number];

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listWebhooks(companyId: string) {
    const endpoints = await this.prisma.webhookEndpoint.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return endpoints.map((ep) => ({
      id: ep.id,
      url: ep.url,
      description: ep.description,
      events: ep.events,
      isActive: ep.isActive,
      displaySecret: `whsec_••••••••${ep.secret.slice(-6)}`,
      lastTriggeredAt: ep.lastTriggeredAt,
      createdAt: ep.createdAt,
    }));
  }

  async createWebhook(companyId: string, dto: CreateWebhookDto) {
    // Validate events if provided
    let events = dto.events;
    if (!events || events.length === 0) {
      events = [...SUPPORTED_WEBHOOK_EVENTS];
    } else {
      const invalid = events.filter((e) => !SUPPORTED_WEBHOOK_EVENTS.includes(e as any) && e !== '*');
      if (invalid.length > 0) {
        throw new BadRequestException({
          status: 'error',
          message: `Invalid event(s): ${invalid.join(', ')}. Supported: ${SUPPORTED_WEBHOOK_EVENTS.join(', ')}`,
        });
      }
    }

    const secret = `whsec_${crypto.randomBytes(20).toString('hex')}`;

    const endpoint = await this.prisma.webhookEndpoint.create({
      data: {
        companyId,
        url: dto.url.trim(),
        description: dto.description?.trim() || null,
        secret,
        events,
        isActive: true,
      },
    });

    return {
      id: endpoint.id,
      url: endpoint.url,
      description: endpoint.description,
      events: endpoint.events,
      secret: endpoint.secret,
      isActive: endpoint.isActive,
      createdAt: endpoint.createdAt,
    };
  }

  async deleteWebhook(companyId: string, id: string) {
    const endpoint = await this.prisma.webhookEndpoint.findFirst({
      where: { id, companyId },
    });

    if (!endpoint) {
      throw new NotFoundException({
        status: 'error',
        message: 'Webhook endpoint not found',
      });
    }

    await this.prisma.webhookEndpoint.delete({
      where: { id },
    });

    return { success: true };
  }

  async testWebhook(companyId: string, id: string) {
    const endpoint = await this.prisma.webhookEndpoint.findFirst({
      where: { id, companyId },
    });

    if (!endpoint) {
      throw new NotFoundException({
        status: 'error',
        message: 'Webhook endpoint not found',
      });
    }

    const payload = {
      event: 'webhook.test',
      companyId,
      timestamp: new Date().toISOString(),
      data: {
        message: 'Instance webhook connection verified successfully!',
        endpointId: endpoint.id,
        subscribedEvents: endpoint.events,
      },
    };

    const payloadString = JSON.stringify(payload);
    const signature = crypto
      .createHmac('sha256', endpoint.secret)
      .update(payloadString)
      .digest('hex');

    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Instance-Signature-256': signature,
          'User-Agent': 'Instance-Webhook-Dispatcher/1.0',
        },
        body: payloadString,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - start;

      if (response.ok) {
        await this.prisma.webhookEndpoint.update({
          where: { id },
          data: { lastTriggeredAt: new Date() },
        });

        return {
          success: true,
          statusCode: response.status,
          latencyMs,
          message: `Webhook ping delivered successfully (HTTP ${response.status}) in ${latencyMs}ms.`,
        };
      } else {
        return {
          success: false,
          statusCode: response.status,
          latencyMs,
          message: `Destination endpoint returned HTTP error ${response.status}: ${response.statusText}`,
        };
      }
    } catch (err: any) {
      const latencyMs = Date.now() - start;
      const isTimeout = err.name === 'AbortError';
      return {
        success: false,
        statusCode: 0,
        latencyMs,
        message: isTimeout
          ? 'Destination endpoint timed out after 6 seconds.'
          : `Connection failed: ${err.message || 'Unknown network error'}`,
      };
    }
  }

  /**
   * Dispatches an event payload asynchronously to all company webhooks subscribed to this event.
   * Fire-and-forget: does not block the caller.
   */
  dispatch(companyId: string, event: WebhookEventName, data: Record<string, any>) {
    // Run in background without blocking the request loop
    setImmediate(async () => {
      try {
        const endpoints = await this.prisma.webhookEndpoint.findMany({
          where: {
            companyId,
            isActive: true,
            events: {
              hasSome: [event, '*'],
            },
          },
        });

        if (endpoints.length === 0) return;

        const payload = {
          event,
          companyId,
          timestamp: new Date().toISOString(),
          data,
        };
        const payloadString = JSON.stringify(payload);

        await Promise.allSettled(
          endpoints.map(async (ep) => {
            try {
              const signature = crypto
                .createHmac('sha256', ep.secret)
                .update(payloadString)
                .digest('hex');

              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 6000);

              const res = await fetch(ep.url, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Instance-Signature-256': signature,
                  'User-Agent': 'Instance-Webhook-Dispatcher/1.0',
                },
                body: payloadString,
                signal: controller.signal,
              });

              clearTimeout(timeoutId);

              if (res.ok) {
                await this.prisma.webhookEndpoint.update({
                  where: { id: ep.id },
                  data: { lastTriggeredAt: new Date() },
                });
              }
            } catch (err: any) {
              this.logger.warn(`Failed to dispatch ${event} to webhook ${ep.id}: ${err.message}`);
            }
          }),
        );
      } catch (err: any) {
        this.logger.error(`Error querying webhooks for ${event}: ${err.message}`);
      }
    });
  }
}
