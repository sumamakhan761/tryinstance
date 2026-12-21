import { describe, it, expect, vi } from 'vitest';
import { InstagramCommentsService } from './instagram-comments.service';

describe('InstagramCommentsService - execution variable interpolation', () => {
  it('safely interpolates regex metacharacters in comment reply and DM templates', async () => {
    const createdJobs: Array<{ jobType: string; payload: { message: string } }> = [];
    const profile = {
      id: 'prof_1',
      username: 'ada',
      fullName: 'Ada Lovelace',
    };
    const mockPrisma = {
      instagramAccount: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'acc_1',
          instagramUserId: 'ig_owner',
          webhookUserId: 'wh_owner',
        }),
      },
      instagramUserProfile: {
        upsert: vi.fn().mockResolvedValue(profile),
        findUnique: vi.fn().mockResolvedValue(profile),
      },
      instagramScheduledPost: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
      automation: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'auto_1',
            isActive: true,
            nodes: [
              {
                nodeId: 'trigger_1',
                type: 'TRIGGER_COMMENT',
                config: { keywords: [] },
              },
              {
                nodeId: 'reply_1',
                type: 'ACTION_REPLY_COMMENT',
                config: { message: 'Price is {{price($)}} for {item[0]}!' },
              },
              {
                nodeId: 'dm_1',
                type: 'ACTION_SEND_DM',
                config: { message: 'DM: {{price($)}} / {item[0]}' },
              },
            ],
          },
        ]),
      },
      automationExecution: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'exec_1' }),
      },
      conversation: {
        upsert: vi.fn().mockResolvedValue({ id: 'conv_1' }),
      },
      backgroundJob: {
        create: vi.fn().mockImplementation(async ({ data }) => {
          createdJobs.push(data);
          return data;
        }),
      },
    };

    const mockRunner = {
      resolveExecutableActionNodes: vi.fn().mockImplementation(async (nodes, _start, ctx) => {
        Object.assign(ctx.variables, { 'price($)': '$19.99', 'item[0]': 'Pro Plan' });
        return nodes.filter((n: { type: string }) => n.type !== 'TRIGGER_COMMENT');
      }),
    };

    const service = new InstagramCommentsService(
      mockPrisma as any,
      undefined,
      undefined,
      mockRunner as any,
    );

    await service.processCommentEvent(
      'ig_owner',
      {
        id: 'comment_1',
        text: 'info please',
        from: { id: 'commenter_1', username: 'ada' },
        media: { id: 'media_1' },
      },
      false,
    );

    const replyJob = createdJobs.find((j) => j.jobType === 'REPLY_COMMENT');
    const dmJob = createdJobs.find((j) => j.jobType === 'SEND_DM');

    expect(replyJob?.payload.message).toBe('Price is $19.99 for Pro Plan!');
    expect(dmJob?.payload.message).toBe('DM: $19.99 / Pro Plan');
  });
});
