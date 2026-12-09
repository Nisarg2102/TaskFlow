import {
  Body,
  Controller,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  passwordRecoveryOtpRequestSchema,
  passwordRecoveryResetRequestSchema,
  passwordRecoveryVerifyRequestSchema,
  type PasswordRecoveryOtpRequest,
  type PasswordRecoveryResetRequest,
  type PasswordRecoveryVerifyRequest,
} from '@tasky/contracts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { RequirePreAuthCsrf } from '../../common/decorators/pre-auth-csrf.decorator';
import { PublicRoute } from '../../common/decorators/public-route.decorator';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import {
  appendSetCookie,
  parseCookieHeader,
  serializeCookie,
} from '../../infrastructure/security/cookies';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { RecoveryService } from './recovery.service';

@Controller('auth/password-recovery')
export class RecoveryController {
  constructor(
    @Inject(RecoveryService) private readonly recoveryService: RecoveryService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('otp')
  @HttpCode(200)
  async requestOtp(
    @Body(new SchemaValidationPipe(passwordRecoveryOtpRequestSchema))
    body: PasswordRecoveryOtpRequest,
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.recoveryService.requestRecoveryOtp({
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
  @Post('verify')
  @HttpCode(200)
  async verifyOtp(
    @Body(new SchemaValidationPipe(passwordRecoveryVerifyRequestSchema))
    body: PasswordRecoveryVerifyRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.recoveryService.verifyRecoveryOtp({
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
  @Post('reset')
  @HttpCode(200)
  async resetPassword(
    @Body(new SchemaValidationPipe(passwordRecoveryResetRequestSchema))
    body: PasswordRecoveryResetRequest,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.recoveryService.resetPassword({
      newPassword: body.newPassword,
      sealedOpCookie: cookies[this.security.operationCookieName],
    });

    appendSetCookie(
      res,
      serializeCookie(this.security.operationCookieName, '', {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 0,
      }),
    );
    appendSetCookie(
      res,
      serializeCookie(this.security.sessionCookieName, '', {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 0,
      }),
    );
    return result;
  }
}
