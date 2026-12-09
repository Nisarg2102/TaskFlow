import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  approveRegistrationRequestSchema,
  googleRegistrationCompleteRequestSchema,
  localRegistrationRequestSchema,
  registrationListQuerySchema,
  registrationOtpRequestSchema,
  registrationOtpVerifyRequestSchema,
  registrationReapplyRequestSchema,
  rejectRegistrationRequestSchema,
  resourceIdSchema,
  type ApproveRegistrationRequest,
  type GoogleRegistrationCompleteRequest,
  type LocalRegistrationRequest,
  type RegistrationListQuery,
  type RegistrationOtpRequest,
  type RegistrationOtpVerifyRequest,
  type RegistrationReapplyRequest,
  type RejectRegistrationRequest,
} from '@tasky/contracts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequirePreAuthCsrf } from '../../common/decorators/pre-auth-csrf.decorator';
import { PublicRoute } from '../../common/decorators/public-route.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type {
  AuthenticatedActor,
  AuthenticatedRequestContext,
} from '../../common/policies/authorization-context';
import {
  appendSetCookie,
  parseCookieHeader,
  serializeCookie,
} from '../../infrastructure/security/cookies';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import type { IssuedSession } from '../auth/session.service';
import { RegistrationService } from './registration.service';

@Controller()
export class RegistrationController {
  constructor(
    @Inject(RegistrationService)
    private readonly registrationService: RegistrationService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('registration/email/otp')
  @HttpCode(200)
  async requestEmailOtp(
    @Body(new SchemaValidationPipe(registrationOtpRequestSchema))
    body: RegistrationOtpRequest,
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.registrationService.requestOtp({
      email: body.email,
      clientIp: req.clientIp ?? '127.0.0.1',
      existingOpCookie: cookies[this.security.operationCookieName],
    });
    if (result.sealedOpCookie) {
      appendSetCookie(
        res,
        serializeCookie(
          this.security.operationCookieName,
          result.sealedOpCookie,
          {
            httpOnly: true,
            secure: this.security.cookieSecure,
            sameSite: 'Lax',
            maxAgeSeconds: 300,
          },
        ),
      );
    }
    return result.response;
  }

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('registration/email/verify')
  @HttpCode(200)
  async verifyEmailOtp(
    @Body(new SchemaValidationPipe(registrationOtpVerifyRequestSchema))
    body: RegistrationOtpVerifyRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.registrationService.verifyOtp({
      otp: body.otp,
      sealedOpCookie: cookies[this.security.operationCookieName],
    });
    appendSetCookie(
      res,
      serializeCookie(
        this.security.operationCookieName,
        result.sealedProofCookie,
        {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 300,
        },
      ),
    );
    return result.response;
  }

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('registration')
  @HttpCode(201)
  async registerLocal(
    @Body(new SchemaValidationPipe(localRegistrationRequestSchema))
    body: LocalRegistrationRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.registrationService.registerLocal({
      input: body,
      sealedOpCookie: cookies[this.security.operationCookieName],
      idempotencyKey,
    });
    this.applyApplicantSessionCookies(res, result.issuedSession);
    return result.response;
  }

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('registration/google/complete')
  @HttpCode(201)
  async completeGoogleRegistration(
    @Body(new SchemaValidationPipe(googleRegistrationCompleteRequestSchema))
    body: GoogleRegistrationCompleteRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.registrationService.completeGoogleRegistration({
      input: body,
      sealedOpCookie: cookies[this.security.operationCookieName],
    });
    this.applyApplicantSessionCookies(res, result.issuedSession);
    return result.response;
  }

  @RequiredSessionScope('RESTRICTED_APPLICANT')
  @Get('registration/me')
  async getMyRegistrationStatus(@CurrentAccount() actor: AuthenticatedActor) {
    return this.registrationService.getMyStatus(actor);
  }

  @RequiredSessionScope('RESTRICTED_APPLICANT')
  @Post('registration/reapply')
  @HttpCode(201)
  async reapply(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(new SchemaValidationPipe(registrationReapplyRequestSchema))
    body: RegistrationReapplyRequest,
  ) {
    return this.registrationService.reapply(actor, body);
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Get('registration-requests')
  async listRequests(
    @Query(new SchemaValidationPipe(registrationListQuerySchema))
    query: RegistrationListQuery,
  ) {
    return this.registrationService.listRequests(query);
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Get('registration-requests/:requestId')
  async getRequestDetail(@Param('requestId') requestId: string) {
    const parsed = resourceIdSchema.safeParse(requestId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.registrationService.getRequestDetail(parsed.data);
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Get('registration-requests/:requestId/history')
  async getRequestHistory(@Param('requestId') requestId: string) {
    const parsed = resourceIdSchema.safeParse(requestId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.registrationService.getRequestHistory(parsed.data);
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Post('registration-requests/:requestId/approve')
  @HttpCode(200)
  async approveRequest(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('requestId') requestId: string,
    @Body(new SchemaValidationPipe(approveRegistrationRequestSchema))
    body: ApproveRegistrationRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    const parsed = resourceIdSchema.safeParse(requestId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.registrationService.approveRequest({
      actor,
      requestId: parsed.data,
      input: body,
      idempotencyKey,
    });
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Post('registration-requests/:requestId/reject')
  @HttpCode(200)
  async rejectRequest(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('requestId') requestId: string,
    @Body(new SchemaValidationPipe(rejectRegistrationRequestSchema))
    body: RejectRegistrationRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    const parsed = resourceIdSchema.safeParse(requestId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.registrationService.rejectRequest({
      actor,
      requestId: parsed.data,
      input: body,
      idempotencyKey,
    });
  }

  private applyApplicantSessionCookies(
    res: ServerResponse,
    issued: IssuedSession,
  ): void {
    const maxAgeSeconds = Math.max(
      60,
      Math.floor((issued.expiresAt.getTime() - Date.now()) / 1000),
    );
    appendSetCookie(
      res,
      serializeCookie(this.security.sessionCookieName, issued.rawToken, {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds,
      }),
    );
    appendSetCookie(
      res,
      serializeCookie(this.security.operationCookieName, '', {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 0,
      }),
    );
    res.setHeader('x-csrf-token', issued.csrfToken);
  }
}
