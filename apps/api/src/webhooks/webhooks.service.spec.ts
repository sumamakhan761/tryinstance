import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { WebhooksService, SUPPORTED_WEBHOOK_EVENTS } from './webhooks.service';

describe('WebhooksService', () => {
  let service: WebhooksService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      webhookEndpoint: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'wh_1',
          ...data,
          createdAt: new Date(),
        })),
        delete: vi.fn().mockResolvedValue({}),
      },
    };
    service = new WebhooksService(mockPrisma);
  });

  it('rejects unsupported event names on createWebhook', async () => {
    await expect(
      service.createWebhook('comp_1', {
        url: 'https://example.com/hook',
        events: ['invalid.event'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates webhook with whsec_ secret and defaults to all supported events', async () => {
    const res = await service.createWebhook('comp_1', {
      url: ' https://example.com/hook ',
      events: [],
    });
    expect(res.secret).toMatch(/^whsec_[a-f0-9]{40}$/);
    expect(res.url).toBe('https://example.com/hook');
    expect(res.events).toEqual([...SUPPORTED_WEBHOOK_EVENTS]);
  });

  it('throws NotFoundException when deleting another company webhook', async () => {
    mockPrisma.webhookEndpoint.findFirst.mockResolvedValueOnce(null);
    await expect(service.deleteWebhook('comp_other', 'wh_1')).rejects.toThrow(NotFoundException);
  });

  it('lists webhooks with masked displaySecret and omits raw secret', async () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const lastTriggeredAt = new Date('2026-01-02T00:00:00.000Z');
    mockPrisma.webhookEndpoint.findMany.mockResolvedValueOnce([
      {
        id: 'wh_1',
        companyId: 'comp_1',
        url: 'https://example.com/hook',
        description: 'Primary hook',
        events: ['lead.qualified'],
        isActive: true,
        secret: 'whsec_0123456789abcdef0123456789abcdef01234567',
        lastTriggeredAt,
        createdAt,
      },
    ]);

    const res = await service.listWebhooks('comp_1');

    expect(res).toEqual([
      {
        id: 'wh_1',
        url: 'https://example.com/hook',
        description: 'Primary hook',
        events: ['lead.qualified'],
        isActive: true,
        displaySecret: 'whsec_••••••••234567',
        lastTriggeredAt,
        createdAt,
      },
    ]);
    expect('secret' in res[0]).toBe(false);
  });
});
