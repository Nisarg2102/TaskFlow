import { Inject, Injectable } from '@nestjs/common';
import type { EmployeeRole } from '@tasky/contracts';
import { EmployeePreviewStaleError } from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';

export type EmployeePreviewOperation = 'ROLE_CHANGE' | 'EMPLOYEE_DELETE';

export interface EmployeePreviewTokenPayload {
  readonly v: 1;
  readonly op: EmployeePreviewOperation;
  readonly actorIdentityId: string;
  readonly employeeId: string;
  readonly employeeVersion: number;
  readonly targetRole?: EmployeeRole;
  readonly stateDigest: string;
  readonly expMs: number;
}

const PREVIEW_TOKEN_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class EmployeePreviewTokenService {
  constructor(
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  computeStateDigest(input: unknown): string {
    return this.crypto.sha256Hex(JSON.stringify(input));
  }

  signToken(payload: Omit<EmployeePreviewTokenPayload, 'v' | 'expMs'>): string {
    const fullPayload: EmployeePreviewTokenPayload = {
      v: 1,
      ...payload,
      expMs: Date.now() + PREVIEW_TOKEN_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString(
      'base64url',
    );
    const sig = this.crypto.hmacSha256Hex(
      this.security.operationContextKey,
      `emp_preview:${encoded}`,
      'v1',
    );
    return `${encoded}.${sig}`;
  }

  verifyToken(params: {
    readonly token: string;
    readonly op: EmployeePreviewOperation;
    readonly actorIdentityId: string;
    readonly employeeId: string;
    readonly expectedVersion: number;
    readonly targetRole?: EmployeeRole;
    readonly expectedStateDigest: string;
  }): void {
    const dotIndex = params.token.indexOf('.');
    if (dotIndex <= 0) {
      throw new EmployeePreviewStaleError();
    }
    const encoded = params.token.slice(0, dotIndex);
    const sig = params.token.slice(dotIndex + 1);
    if (
      !this.crypto.verifyVersionedHmac(
        this.security.operationContextKey,
        `emp_preview:${encoded}`,
        sig,
        'v1',
      )
    ) {
      throw new EmployeePreviewStaleError();
    }

    let parsed: EmployeePreviewTokenPayload;
    try {
      parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as EmployeePreviewTokenPayload;
    } catch {
      throw new EmployeePreviewStaleError();
    }

    if (
      !parsed ||
      parsed.v !== 1 ||
      parsed.op !== params.op ||
      parsed.actorIdentityId !== params.actorIdentityId ||
      parsed.employeeId !== params.employeeId ||
      parsed.employeeVersion !== params.expectedVersion ||
      (params.targetRole !== undefined &&
        parsed.targetRole !== params.targetRole) ||
      parsed.stateDigest !== params.expectedStateDigest ||
      typeof parsed.expMs !== 'number' ||
      parsed.expMs <= Date.now()
    ) {
      throw new EmployeePreviewStaleError();
    }
  }
}
