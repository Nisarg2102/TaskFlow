import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import { InvalidCursorError } from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';

export interface CompletedCursorPayload {
  readonly v: 1;
  readonly viewerId: string;
  readonly filterDigest: string;
  readonly expMs: number;
  readonly reviewedAtIso: string;
  readonly taskId: string;
}

@Injectable()
export class CompletedCursorService {
  constructor(
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  computeFilterDigest(filters: Record<string, unknown>): string {
    const sorted = Object.keys(filters)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        if (filters[key] !== undefined && filters[key] !== '') {
          acc[key] = filters[key];
        }
        return acc;
      }, {});
    return this.crypto.sha256Hex(JSON.stringify(sorted));
  }

  encodeCursor(params: {
    readonly viewerId: string;
    readonly filterDigest: string;
    readonly reviewedAt: Date;
    readonly taskId: string;
  }): string {
    const payload: CompletedCursorPayload = {
      v: 1,
      viewerId: params.viewerId,
      filterDigest: params.filterDigest,
      expMs:
        Date.now() + SECURITY_LIFETIMES.completedCursorValiditySeconds * 1000,
      reviewedAtIso: params.reviewedAt.toISOString(),
      taskId: params.taskId,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );
    const sig = this.crypto.hmacSha256Hex(
      this.security.sessionSecret,
      `completed_cursor:${encoded}`,
      'v1',
    );
    return `${encoded}.${sig}`;
  }

  decodeAndVerify(
    cursor: string,
    viewerId: string,
    expectedFilterDigest: string,
  ): { readonly reviewedAt: Date; readonly taskId: string } {
    const dotIndex = cursor.indexOf('.');
    if (dotIndex <= 0) {
      throw new InvalidCursorError();
    }
    const encoded = cursor.slice(0, dotIndex);
    const sig = cursor.slice(dotIndex + 1);
    if (
      !this.crypto.verifyVersionedHmac(
        this.security.sessionSecret,
        `completed_cursor:${encoded}`,
        sig,
        'v1',
      )
    ) {
      throw new InvalidCursorError();
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as CompletedCursorPayload;
      if (
        !parsed ||
        parsed.v !== 1 ||
        parsed.viewerId !== viewerId ||
        parsed.filterDigest !== expectedFilterDigest ||
        typeof parsed.expMs !== 'number' ||
        parsed.expMs <= Date.now()
      ) {
        throw new InvalidCursorError();
      }
      const reviewedAt = new Date(parsed.reviewedAtIso);
      if (Number.isNaN(reviewedAt.getTime()) || !parsed.taskId) {
        throw new InvalidCursorError();
      }
      return { reviewedAt, taskId: parsed.taskId };
    } catch (error) {
      if (error instanceof InvalidCursorError) {
        throw error;
      }
      throw new InvalidCursorError();
    }
  }
}
