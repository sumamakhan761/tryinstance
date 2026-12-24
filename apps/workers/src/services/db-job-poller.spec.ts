import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { dbJobPoller, DbJobPoller, REALTIME_JOB_TYPES, MEDIA_JOB_TYPES } from './db-job-poller';
import { prisma } from '@instance/db';

const processPublishPostJob = vi.fn();
const processSendMessageJob = vi.fn();

vi.mock('@instance/db', () => ({
  prisma: {
    backgroundJob: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe('DbJobPoller (Dual Pipeline)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    dbJobPoller.stop();
    vi.useRealTimers();
  });


describe('deferred job expiration', () => {
  const TWO_HOURS = 2 * 60 * 60 * 1000;
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  const now = new Date('2026-12-24T12:00:00Z');

  beforeEach(() => {
    vi.setSystemTime(now);
    vi.mocked(prisma.backgroundJob.updateMany).mockResolvedValue({
      count: 1,
    } as any);
  });

  it('keeps ContainerNotReadyError jobs pending within 2 hours', async () => {
    const poller = new DbJobPoller();

    const candidate = {
      id: 'job-1',
      jobType: 'PUBLISH_INSTAGRAM_POST',
      createdAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      attempts: 2,
      maxAttempts: 3,
      payload: {},
    };

    const error = new Error('Container is still processing');
    error.name = 'ContainerNotReadyError';

    vi.mocked(processPublishPostJob).mockRejectedValueOnce(error);

    await (poller as any).claimAndExecute(candidate, now, 'MEDIA');

    const updateCall =
      vi.mocked(prisma.backgroundJob.updateMany).mock.calls[1][0];

    expect(updateCall.data).toMatchObject({
      status: 'PENDING',
      attempts: 2,
      lastError: 'Deferred: Container is still processing',
    });
  });

  it('fails ContainerNotReadyError jobs older than 2 hours', async () => {
    const poller = new DbJobPoller();

    const candidate = {
      id: 'job-2',
      jobType: 'PUBLISH_INSTAGRAM_POST',
      createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      attempts: 2,
      maxAttempts: 3,
      payload: {},
    };

    const error = new Error('Container is still processing');
    error.name = 'ContainerNotReadyError';

    vi.mocked(processPublishPostJob).mockRejectedValueOnce(error);

    await (poller as any).claimAndExecute(candidate, now, 'MEDIA');

    const updateCall =
      vi.mocked(prisma.backgroundJob.updateMany).mock.calls[1][0];

    expect(updateCall.data).toMatchObject({
      status: 'FAILED',
      lastError: 'Timed out waiting for Instagram media processing',
      lockedAt: null,
      lockedBy: null,
    });
  });

  it('keeps RateLimitRescheduleError jobs pending within 24 hours', async () => {
    const poller = new DbJobPoller();

    const candidate = {
      id: 'job-3',
      jobType: 'SEND_DM',
      createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      attempts: 2,
      maxAttempts: 3,
      payload: {},
    };

    const error = new Error('Meta rate limit reached');
    error.name = 'RateLimitRescheduleError';

    vi.mocked(processSendMessageJob).mockRejectedValueOnce(error);

    await (poller as any).claimAndExecute(candidate, now, 'REALTIME');

    const updateCall =
      vi.mocked(prisma.backgroundJob.updateMany).mock.calls[1][0];

    expect(updateCall.data).toMatchObject({
      status: 'PENDING',
      attempts: 2,
      lastError: 'Deferred: Meta rate limit reached',
    });
  });

  it('fails RateLimitRescheduleError jobs older than 24 hours', async () => {
    const poller = new DbJobPoller();

    const candidate = {
      id: 'job-4',
      jobType: 'SEND_DM',
      createdAt: new Date(now.getTime() - 25 * 60 * 60 * 1000),
      attempts: 2,
      maxAttempts: 3,
      payload: {},
    };

    const error = new Error('Meta rate limit reached');
    error.name = 'RateLimitRescheduleError';

    vi.mocked(processSendMessageJob).mockRejectedValueOnce(error);

    await (poller as any).claimAndExecute(candidate, now, 'REALTIME');

    const updateCall =
      vi.mocked(prisma.backgroundJob.updateMany).mock.calls[1][0];

    expect(updateCall.data).toMatchObject({
      status: 'FAILED',
      lastError: 'Expired waiting for Meta rate limit',
      lockedAt: null,
      lockedBy: null,
    });
  });
});


  it('correctly categorizes real-time messaging versus media/background job types', () => {
    expect(REALTIME_JOB_TYPES).toContain('SEND_DM');
    expect(REALTIME_JOB_TYPES).toContain('REPLY_COMMENT');
    expect(REALTIME_JOB_TYPES).not.toContain('PUBLISH_INSTAGRAM_POST');
    expect(REALTIME_JOB_TYPES).not.toContain('FETCH_PROFILE');

    expect(MEDIA_JOB_TYPES).toContain('PUBLISH_INSTAGRAM_POST');
    expect(MEDIA_JOB_TYPES).toContain('FETCH_PROFILE');
    expect(MEDIA_JOB_TYPES).not.toContain('SEND_DM');
    expect(MEDIA_JOB_TYPES).not.toContain('REPLY_COMMENT');
  });

  it('starts dual pipeline timers with custom intervals and stops cleanly', () => {
    const poller = new DbJobPoller();
    poller.start({
      realtimeIntervalMs: 250,
      mediaIntervalMs: 1500,
      realtimeBatchSize: 30,
      mediaBatchSize: 10,
    });

    expect((poller as any).isRunning).toBe(true);
    expect((poller as any).realtimeIntervalMs).toBe(250);
    expect((poller as any).mediaIntervalMs).toBe(1500);
    expect((poller as any).realtimeBatchSize).toBe(30);
    expect((poller as any).mediaBatchSize).toBe(10);

    poller.stop();
    expect((poller as any).isRunning).toBe(false);
  });

  it('queries only real-time job types in pollRealtimeQueue', async () => {
    const poller = new DbJobPoller();
    vi.mocked(prisma.backgroundJob.findMany).mockResolvedValueOnce([]);

    await (poller as any).pollRealtimeQueue();

    expect(prisma.backgroundJob.findMany).toHaveBeenCalledTimes(1);
    const callArgs = vi.mocked(prisma.backgroundJob.findMany).mock.calls[0][0];
    expect(callArgs?.where?.jobType).toEqual({ in: REALTIME_JOB_TYPES });
  });

  it('queries only non-real-time job types in pollMediaQueue', async () => {
    const poller = new DbJobPoller();
    vi.mocked(prisma.backgroundJob.findMany).mockResolvedValueOnce([]);

    await (poller as any).pollMediaQueue();

    expect(prisma.backgroundJob.findMany).toHaveBeenCalledTimes(1);
    const callArgs = vi.mocked(prisma.backgroundJob.findMany).mock.calls[0][0];
    expect(callArgs?.where?.jobType).toEqual({ notIn: REALTIME_JOB_TYPES });
  });
});

