import { Pool } from 'pg';

export function chatConnection(env: NodeJS.ProcessEnv) {
  const url = new URL(env.CHAT_DATABASE_URL ?? '');
  const expected = env.TASKFLOW_DEMO === '1' ? 'chat_demo' : 'chat_original';
  const test =
    env.TASKFLOW_CHAT_TEST === '1' &&
    env.NODE_ENV !== 'production' &&
    url.pathname === '/chat_test';
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hash)
    throw Error('Invalid chat connection');
  if (
    env.NODE_ENV !== 'production' &&
    url.hostname === '127.0.0.1' &&
    !env.CHAT_DATABASE_HOST &&
    !url.search &&
    (test ||
      (url.pathname === '/' + expected &&
        url.port === (expected === 'chat_demo' ? '5446' : '5445')))
  )
    return url.href;
  const business = new URL(env.DATABASE_URL ?? '');
  const endpoint = (host: string) => host.split('.')[0].replace(/-pooler$/, '');
  if (
    env.NODE_ENV !== 'production' ||
    env.TASKFLOW_DEMO === '1' ||
    url.hostname !== env.CHAT_DATABASE_HOST ||
    !url.hostname.endsWith('.neon.tech') ||
    endpoint(url.hostname) === endpoint(business.hostname) ||
    url.pathname !== '/chat_original' ||
    !url.username ||
    !url.password ||
    (url.port && url.port !== '5432') ||
    url.search !== '?sslmode=verify-full'
  )
    throw Error('Chat storage isolation required');
  return url.href;
}

// No fallback to the durable business database.
export class ChatStore {
  private pool?: Pool;
  get enabled() {
    return Boolean(process.env.CHAT_DATABASE_URL);
  }
  private get db() {
    if (!this.pool) {
      this.pool = new Pool({
        connectionString: chatConnection(process.env),
        max: 10,
        // Keep pooled connections across the one-minute cleanup interval.
        idleTimeoutMillis: 75000,
        connectionTimeoutMillis: 10000,
        statement_timeout: 4000,
      });
      this.pool.on('error', () => console.warn('Chat connection unavailable'));
    }
    return this.pool;
  }
  async onModuleDestroy() {
    await this.pool?.end();
  }
  async send(sender: string, recipient: string, text: string, retry: string) {
    const { rows } = await this.db.query<{ id: string }>(
      `INSERT INTO chat_message(sender,recipient,body,retry) VALUES($1,$2,$3,$4)
 ON CONFLICT(sender,retry) DO UPDATE SET retry=excluded.retry
 WHERE chat_message.recipient=excluded.recipient AND chat_message.body=excluded.body AND chat_message.expires>statement_timestamp()
 RETURNING id`,
      [sender, recipient, text, retry],
    );
    return rows[0];
  }
  async history(me: string, peer: string, before?: string) {
    return (
      await this.db.query(
        `SELECT id,sender,body as text,sent,expires,seen FROM chat_message
 WHERE least(sender,recipient)=least($1::uuid,$2::uuid) AND greatest(sender,recipient)=greatest($1::uuid,$2::uuid)
 AND expires>statement_timestamp() AND id<coalesce($3::uuid,'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)
 ORDER BY id DESC LIMIT 50`,
        [me, peer, before],
      )
    ).rows;
  }
  async read(me: string, peer: string, ids: string[]) {
    const result = await this.db.query(
      `WITH eligible AS (
       SELECT id FROM chat_message WHERE recipient=$1 AND sender=$2 AND id=ANY($3::uuid[]) AND expires>statement_timestamp()
      ) UPDATE chat_message SET seen=coalesce(seen,statement_timestamp())
       WHERE id IN (SELECT id FROM eligible) AND (SELECT count(*) FROM eligible)=cardinality($3::uuid[])`,
      [me, peer, [...new Set(ids)]],
    );
    return !!result.rowCount;
  }
  async list(me: string, summary: boolean) {
    if (summary)
      return (
        await this.db.query<{ id: string; unread: Date[] }>(
          `SELECT sender as id,array_agg(expires) unread FROM chat_message WHERE recipient=$1 AND seen IS NULL AND expires>statement_timestamp() GROUP BY sender ORDER BY max(sent) DESC`,
          [me],
        )
      ).rows;
    return (
      await this.db.query<{ id: string; unread: Date[] }>(
        `WITH active AS (
 SELECT CASE WHEN sender=$1 THEN recipient ELSE sender END peer,id,sent,expires,left(body,100) preview,recipient=$1 AND seen IS NULL incoming
 FROM chat_message WHERE (sender=$1 OR recipient=$1) AND expires>statement_timestamp())
 SELECT DISTINCT ON(peer) peer AS id,sent,expires,preview,
 coalesce(array_agg(expires) FILTER (WHERE incoming) OVER(PARTITION BY peer),'{}') unread
 FROM active ORDER BY peer,active.sent DESC,active.id DESC`,
        [me],
      )
    ).rows;
  }
  async purge(id: string) {
    await this.db.query(
      'DELETE FROM chat_message WHERE sender=$1 OR recipient=$1',
      [id],
    );
  }
  async cleanup() {
    const result = await this.db.query(
      `DELETE FROM chat_message WHERE id IN (SELECT id FROM chat_message WHERE expires<=statement_timestamp() ORDER BY expires LIMIT 500 FOR UPDATE SKIP LOCKED)`,
    );
    return result.rowCount ?? 0;
  }
  async participants() {
    return (
      await this.db.query<{ id: string }>(
        'SELECT sender AS id FROM chat_message UNION SELECT recipient FROM chat_message',
      )
    ).rows.map((r) => r.id);
  }
  async backlog() {
    return (
      await this.db.query(
        'SELECT count(*)::int AS n FROM chat_message WHERE expires<=statement_timestamp()',
      )
    ).rows[0].n as number;
  }
}
