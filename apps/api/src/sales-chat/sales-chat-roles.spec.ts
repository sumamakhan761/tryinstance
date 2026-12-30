import { describe, expect, it } from 'vitest';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../common/guards/roles.guard';
import { SalesChatController } from './sales-chat.controller';

function makeContext(handler: Function, role: string): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => SalesChatController,
    switchToHttp: () => ({
      getRequest: () => ({ user: { role } }),
    }),
  } as unknown as ExecutionContext;
}

describe('SalesChatController RBAC for Meta sync and self-reflection', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  const protectedHandlers = [
    ['syncMetaConversation', SalesChatController.prototype.syncMetaConversation],
    ['syncAllMeta', SalesChatController.prototype.syncAllMeta],
    ['runSelfReflection', SalesChatController.prototype.runSelfReflection],
  ] as const;

  it.each(protectedHandlers)('%s rejects VIEWER with 403 Forbidden', (_name, handler) => {
    const context = makeContext(handler, 'VIEWER');
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it.each(protectedHandlers)(
    '%s allows OWNER, ADMIN, and MAINTAINER',
    (_name, handler) => {
      for (const role of ['OWNER', 'ADMIN', 'MAINTAINER']) {
        const context = makeContext(handler, role);
        expect(guard.canActivate(context)).toBe(true);
      }
    },
  );
});
