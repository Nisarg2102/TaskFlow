import { Inject, Injectable } from '@nestjs/common';
import { ChatStore } from '@tasky/database';
import { createHash } from 'node:crypto';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import {
  DatabaseUnavailableError,
  InvalidSessionScopeError,
  ResourceNotFoundError,
  IdempotencyPayloadConflictError,
} from '../../common/errors';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';

const identity = { id: true, role: true, fullName: true } as const;
@Injectable()
export class ChatService {
  constructor(
    @Inject(ChatStore) private store: ChatStore,
    @Inject(DatabaseService) private database: DatabaseService,
    @Inject(RateLimitService) private rate: RateLimitService,
  ) {}
  private async authorize(actor: AuthenticatedActor, send = false) {
    if (
      !actor.role ||
      actor.sessionScope !== 'EMPLOYEE' ||
      actor.status !== 'ACTIVE'
    )
      throw new InvalidSessionScopeError();
    if (!this.store.enabled) throw new DatabaseUnavailableError();
    await this.rate.enforce(
      {
        scopeType: 'ACCOUNT',
        operation: send ? 'chat.send' : 'chat.access',
        maxRequests: send ? 40 : 300,
        windowSeconds: 60,
      },
      createHash('sha256').update(actor.accountId).digest('hex'),
    );
    return actor.accountId;
  }
  private unavailable() {
    return new ResourceNotFoundError(
      'EMPLOYEE_NOT_FOUND',
      'Conversation unavailable.',
    );
  }
  async directory(actor: AuthenticatedActor, search = '') {
    const me = await this.authorize(actor);
    const people = await this.database.getReadClient().account.findMany({
      where: { id: { not: me }, status: 'ACTIVE', role: { not: null } },
      select: identity,
      orderBy: { fullName: 'asc' },
    });
    return people.filter((p) =>
      (p.fullName + ' ' + p.role + (p.role === 'HEAD' ? ' HOD (Head)' : ''))
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    );
  }
  async list(actor: AuthenticatedActor, summary: boolean) {
    const me = await this.authorize(actor);
    const rows = await this.store.list(me, summary);
    const people = rows.length
      ? await this.database.getReadClient().account.findMany({
          where: {
            id: { in: rows.map((x) => x.id) },
            status: 'ACTIVE',
            role: { not: null },
          },
          select: identity,
        })
      : [];
    const byId = new Map(people.map((p) => [p.id, p]));
    return {
      now: new Date().toISOString(),
      items: rows
        .filter((x) => byId.has(x.id))
        .map((x) => ({ ...x, ...byId.get(x.id) })),
    };
  }
  private async pair<T>(
    actor: AuthenticatedActor,
    peer: string,
    send: boolean,
    run: (me: string) => Promise<T>,
  ) {
    const me = await this.authorize(actor, send);
    if (me === peer) throw this.unavailable();
    // Serialize with employee removal without copying chat into business storage.
    return this.database.getWriteClient().$transaction(async (tx) => {
      const active = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM app.accounts WHERE id IN (${me}::uuid,${peer}::uuid) AND status='ACTIVE' AND role IS NOT NULL ORDER BY id FOR SHARE`;
      if (active.length !== 2) throw this.unavailable();
      const employee = await tx.account.findUniqueOrThrow({
        where: { id: peer },
        select: identity,
      });
      return { employee, result: await run(me) };
    });
  }
  async history(actor: AuthenticatedActor, peer: string, before?: string) {
    const { employee, result } = await this.pair(actor, peer, false, (me) =>
      this.store.history(me, peer, before),
    );
    return { now: new Date().toISOString(), employee, messages: result };
  }
  async send(
    actor: AuthenticatedActor,
    peer: string,
    text: string,
    retry: string,
  ) {
    const { result } = await this.pair(actor, peer, true, (me) =>
      this.store.send(me, peer, text, retry),
    );
    if (!result) throw new IdempotencyPayloadConflictError();
    return { ok: true };
  }
  async read(actor: AuthenticatedActor, peer: string, ids: string[]) {
    const { result } = await this.pair(actor, peer, false, (me) =>
      this.store.read(me, peer, ids),
    );
    if (!result) throw this.unavailable();
    return { ok: true };
  }
}
