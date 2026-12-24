import { Inject, Injectable } from '@nestjs/common';
import type { Prisma, TransactionContext } from '@tasky/database';
import type { RegistrationListQuery } from '@tasky/contracts';
import { formatReadableIdentifier } from '@tasky/utils';
import { DatabaseService } from '../../infrastructure/database/database.service';

@Injectable()
export class RegistrationRepository {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async allocateReadableRequestId(ctx: TransactionContext): Promise<string> {
    const rows = await ctx.tx.$queryRaw<Array<{ seq: bigint }>>`
      SELECT nextval('app.registration_readable_id_seq')::bigint AS seq
    `;
    return formatReadableIdentifier('REQ', rows[0]!.seq);
  }

  async findActiveReviewersInTransaction(
    ctx: TransactionContext,
  ): Promise<Array<{ id: string; email: string; fullName: string }>> {
    return ctx.tx.account.findMany({
      where: {
        status: 'ACTIVE',
        role: { in: ['ADMIN', 'HEAD'] },
      },
      select: { id: true, email: true, fullName: true },
    });
  }

  async lockForReview(
    ctx: TransactionContext,
    requestId: string,
  ): Promise<{
    readonly request: {
      readonly id: string;
      readonly readableRequestId: string;
      readonly applicantIdentityId: string;
      readonly fullName: string;
      readonly email: string;
      readonly requestedRole: 'HOD' | 'MEMBER';
      readonly status: 'PENDING' | 'APPROVED' | 'REJECTED';
      readonly version: number;
    };
    readonly applicantStatus: 'PENDING' | 'REJECTED' | 'ACTIVE';
  } | null> {
    const metaRows = await ctx.tx.$queryRaw<
      Array<{ applicant_identity_id: string }>
    >`
      SELECT applicant_identity_id
      FROM app.registration_requests
      WHERE id = ${requestId}::uuid
    `;
    const applicantId = metaRows[0]?.applicant_identity_id;
    if (!applicantId) {
      return null;
    }

    // Lock applicant account first, then registration_requests row consistently.
    const accountRows = await ctx.tx.$queryRaw<
      Array<{ id: string; status: 'PENDING' | 'REJECTED' | 'ACTIVE' }>
    >`
      SELECT id, status
      FROM app.accounts
      WHERE id = ${applicantId}::uuid
      FOR UPDATE
    `;
    const accountRow = accountRows[0];
    if (!accountRow) {
      return null;
    }

    const requestRows = await ctx.tx.$queryRaw<
      Array<{
        id: string;
        readableRequestId: string;
        applicantIdentityId: string;
        fullName: string;
        email: string;
        requestedRole: 'HOD' | 'MEMBER';
        status: 'PENDING' | 'APPROVED' | 'REJECTED';
        version: number;
      }>
    >`
      SELECT
        id,
        request_id AS "readableRequestId",
        applicant_identity_id AS "applicantIdentityId",
        full_name AS "fullName",
        email,
        requested_role AS "requestedRole",
        status,
        version
      FROM app.registration_requests
      WHERE id = ${requestId}::uuid
      FOR UPDATE
    `;
    const requestRow = requestRows[0];
    if (!requestRow) {
      return null;
    }

    return {
      request: requestRow,
      applicantStatus: accountRow.status,
    };
  }

  async findLatestByApplicant(applicantIdentityId: string) {
    return this.database.getReadClient().registrationRequest.findFirst({
      where: { applicantIdentityId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async listRequests(query: RegistrationListQuery) {
    const where: Prisma.RegistrationRequestWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.requestedRole) {
      where.requestedRole = query.requestedRole;
    }
    if (query.search) {
      where.OR = [
        { readableRequestId: { contains: query.search, mode: 'insensitive' } },
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.createdFrom || query.createdTo) {
      where.createdAt = {
        ...(query.createdFrom ? { gte: new Date(query.createdFrom) } : {}),
        ...(query.createdTo ? { lte: new Date(query.createdTo) } : {}),
      };
    }
    if (query.reviewedFrom || query.reviewedTo) {
      where.reviewedAt = {
        ...(query.reviewedFrom ? { gte: new Date(query.reviewedFrom) } : {}),
        ...(query.reviewedTo ? { lte: new Date(query.reviewedTo) } : {}),
      };
    }

    const orderBy: Prisma.RegistrationRequestOrderByWithRelationInput[] =
      query.sort === 'createdAtAsc'
        ? [{ createdAt: 'asc' }, { id: 'asc' }]
        : query.sort === 'reviewedAtDesc'
          ? [{ reviewedAt: 'desc' }, { createdAt: 'desc' }]
          : query.sort === 'reviewedAtAsc'
            ? [{ reviewedAt: 'asc' }, { createdAt: 'asc' }]
            : [{ createdAt: 'desc' }, { id: 'desc' }];

    const readClient = this.database.getReadClient();
    const skip = (query.page - 1) * query.pageSize;

    const [totalItems, items] = await Promise.all([
      readClient.registrationRequest.count({ where }),
      readClient.registrationRequest.findMany({
        where,
        orderBy,
        skip,
        take: query.pageSize,
        include: {
          reviewedBy: {
            select: {
              id: true,
              historicalName: true,
              account: { select: { fullName: true } },
            },
          },
        },
      }),
    ]);

    return { totalItems, items };
  }

  async findByIdWithReviewer(requestId: string) {
    return this.database.getReadClient().registrationRequest.findUnique({
      where: { id: requestId },
      include: {
        reviewedBy: {
          select: {
            id: true,
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
      },
    });
  }

  async findHistoryByApplicantIdentity(applicantIdentityId: string) {
    return this.database.getReadClient().registrationRequest.findMany({
      where: { applicantIdentityId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        reviewedBy: {
          select: {
            id: true,
            historicalName: true,
            account: { select: { fullName: true } },
          },
        },
      },
    });
  }
}
