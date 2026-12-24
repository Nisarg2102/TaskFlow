import 'reflect-metadata';
import { ChatStore } from '@tasky/database';
import { ChatService } from '../src/modules/chat/chat.service';
import { DatabaseService } from '../src/infrastructure/database/database.service';
import { RateLimitService } from '../src/infrastructure/rate-limiting/rate-limit.service';
import { InvalidSessionScopeError } from '../src/common/errors';
import type { AuthenticatedActor } from '../src/common/policies/authorization-context';

describe('CR-004 account eligibility', () => {
  it.each(['PENDING', 'REJECTED'] as const)(
    'rejects %s applicants across all operations before storage',
    async (status) => {
      const db = new DatabaseService('');
      const service = new ChatService(
        new ChatStore(),
        db,
        new RateLimitService(db),
      );
      const actor: AuthenticatedActor = {
        status,
        role: null,
        sessionScope: 'RESTRICTED_APPLICANT',
        sessionId: 'test',
        identityId: 'test',
        accountId: 'test',
        reauthenticatedAt: null,
      };
      for (const operation of [
        () => service.directory(actor),
        () => service.list(actor, true),
        () => service.list(actor, false),
        () => service.send(actor, 'peer', 'test', 'retry'),
        () => service.history(actor, 'peer'),
        () => service.read(actor, 'peer', ['id']),
      ]) {
        await expect(operation()).rejects.toBeInstanceOf(
          InvalidSessionScopeError,
        );
      }
    },
  );
});
