import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SalesChatFollowUpService } from './sales-chat-follow-up.service';

describe('SalesChatFollowUpService.sendFollowUpNow', () => {
  let service: SalesChatFollowUpService;
  let mockPrisma: any;
  let mockAiConnectors: any;

  beforeEach(() => {
    mockPrisma = {
      pendingFollowUp: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'followup_1',
          conversationId: 'conv_1',
          instagramAccountId: 'ig_1',
          instagramUserId: 'lead_1',
          message: null,
          conversation: { instagramAccount: { companyId: 'company_1' }, aiAgentConfig: {}, messages: [] },
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      message: {
        findMany: vi.fn().mockResolvedValue([
          { direction: 'OUTBOUND', content: 'It starts at $49.', messageType: 'TEXT' },
          { direction: 'INBOUND', content: 'How much is it?', messageType: 'TEXT' },
        ]),
      },
      company: { findUnique: vi.fn().mockResolvedValue(null) },
      salesPrompt: { findUnique: vi.fn().mockResolvedValue(null) },
      instagramUserProfile: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    mockAiConnectors = {
      dispatchCompletion: vi.fn().mockResolvedValue({ content: 'Any questions so far?' }),
    };
    service = new SalesChatFollowUpService(mockPrisma, mockAiConnectors);
  });

  it('leaves internal notes out of the messages used for the AI transcript', async () => {
    await service.sendFollowUpNow('company_1', 'followup_1');

    expect(mockPrisma.message.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId: 'conv_1', messageType: { not: 'INTERNAL_NOTE' } },
      }),
    );
  });

  it('wraps the transcript in conversation_transcript tags', async () => {
    await service.sendFollowUpNow('company_1', 'followup_1');

    const prompt = mockAiConnectors.dispatchCompletion.mock.calls[0][1].messages[0].content;
    expect(prompt).toContain(
      '<conversation_transcript>\nLead: How much is it?\nAI: It starts at $49.\n</conversation_transcript>',
    );
  });
});
