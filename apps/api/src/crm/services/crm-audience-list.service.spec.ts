import { describe, expect, it, vi } from 'vitest';
import { CrmAudienceListService } from './crm-audience-list.service';

describe('CrmAudienceListService.getAudienceLists', () => {
  const now = new Date('2026-12-26T00:00:00.000Z');

  function makeList(id: string, name: string) {
    return {
      id,
      name,
      description: null,
      icon: null,
      color: null,
      isPinned: false,
      pinnedOrder: 0,
      createdAt: now,
      updatedAt: now,
    };
  }

  it('returns zero counts for an empty list and does not use include to load members', async () => {
    const findMany = vi.fn().mockResolvedValue([makeList('list-empty', 'Empty')]);
    const queryRaw = vi.fn().mockResolvedValue([]);
    const prisma = {
      audienceList: { findMany },
      client: {
        audienceList: { findMany },
        $queryRaw: queryRaw,
      },
    };

    const service = new CrmAudienceListService(prisma as any);
    const result = await service.getAudienceLists('company-1');

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0][0]).not.toHaveProperty('include');
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'list-empty',
      name: 'Empty',
      totalContacts: 0,
      emailCount: 0,
      phoneCount: 0,
    });
  });

  it('returns correct counts for email-only, phone-only, and mixed lists', async () => {
    const findMany = vi.fn().mockResolvedValue([
      makeList('list-email', 'Email Only'),
      makeList('list-phone', 'Phone Only'),
      makeList('list-mixed', 'Mixed'),
    ]);
    const queryRaw = vi.fn().mockResolvedValue([
      { audienceListId: 'list-email', totalContacts: 2, emailCount: 2, phoneCount: 0 },
      { audienceListId: 'list-phone', totalContacts: 3, emailCount: 0, phoneCount: 3 },
      { audienceListId: 'list-mixed', totalContacts: 4, emailCount: 3, phoneCount: 2 },
    ]);
    const prisma = {
      audienceList: { findMany },
      client: {
        audienceList: { findMany },
        $queryRaw: queryRaw,
      },
    };

    const service = new CrmAudienceListService(prisma as any);
    const result = await service.getAudienceLists('company-1');

    expect(findMany.mock.calls[0][0]).not.toHaveProperty('include');
    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      expect.objectContaining({
        id: 'list-email',
        totalContacts: 2,
        emailCount: 2,
        phoneCount: 0,
      }),
      expect.objectContaining({
        id: 'list-phone',
        totalContacts: 3,
        emailCount: 0,
        phoneCount: 3,
      }),
      expect.objectContaining({
        id: 'list-mixed',
        totalContacts: 4,
        emailCount: 3,
        phoneCount: 2,
      }),
    ]);
  });

  it('returns empty array without querying raw stats when there are no lists', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const queryRaw = vi.fn();
    const prisma = {
      audienceList: { findMany },
      client: {
        audienceList: { findMany },
        $queryRaw: queryRaw,
      },
    };

    const service = new CrmAudienceListService(prisma as any);
    const result = await service.getAudienceLists('company-1');

    expect(result).toEqual([]);
    expect(queryRaw).not.toHaveBeenCalled();
  });
});
