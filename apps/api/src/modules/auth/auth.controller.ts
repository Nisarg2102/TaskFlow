import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  googleOAuthIntentSchema,
  loginRequestSchema,
  reauthenticateRequestSchema,
  type LoginRequest,
  type ReauthenticateRequest,
} from '@tasky/contracts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { PublicRoute } from '../../common/decorators/public-route.decorator';
import { RequirePreAuthCsrf } from '../../common/decorators/pre-auth-csrf.decorator';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import {
  appendSetCookie,
  parseCookieHeader,
  serializeCookie,
} from '../../infrastructure/security/cookies';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { AuthService } from './auth.service';
import type { IssuedSession } from './session.service';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  @PublicRoute()
  @Get('csrf')
  getCsrfToken(
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const { payload, preAuthNonceToCookie } =
      this.authService.issueCsrfContext(req);

    if (preAuthNonceToCookie) {
      appendSetCookie(
        res,
        serializeCookie(this.security.csrfCookieName, preAuthNonceToCookie, {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 3600,
        }),
      );
    }
    res.setHeader('x-csrf-token', payload.csrfToken);
    return payload;
  }

  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new SchemaValidationPipe(loginRequestSchema)) body: LoginRequest,
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const result = await this.authService.loginWithPassword(
      body,
      req.clientIp ?? '127.0.0.1',
    );
    this.applySessionCookies(res, result.issuedSession);
    return result.response;
  }

  @PublicRoute()
  @Get('google')
  startGoogleAuth(
    @Query('intent') intentRaw: string | undefined,
    @Res() res: ServerResponse,
  ): void {
    const parsedIntent = googleOAuthIntentSchema.safeParse(
      intentRaw ?? 'LOGIN',
    );
    const intent = parsedIntent.success ? parsedIntent.data : 'LOGIN';
    const { redirectUrl, sealedStateCookie } =
      this.authService.startGoogleFlow(intent);

    appendSetCookie(
      res,
      serializeCookie(this.security.operationCookieName, sealedStateCookie, {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 600,
      }),
    );
    res.statusCode = 302;
    res.setHeader('Location', redirectUrl);
    res.end();
  }

  @PublicRoute()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: IncomingMessage,
    @Res() res: ServerResponse,
  ): Promise<void> {
    if (oauthError) {
      appendSetCookie(
        res,
        serializeCookie(this.security.operationCookieName, '', {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 0,
        }),
      );
      const safeError =
        oauthError === 'access_denied' ? 'oauth_cancelled' : 'oauth_failed';
      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${this.security.env.APP_ORIGIN}/login?error=${safeError}`,
      );
      res.end();
      return;
    }

    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await this.authService.completeGoogleCallback({
      code: code ?? '',
      state: state ?? '',
      sealedCookie: cookies[this.security.operationCookieName],
    });

    if (result.outcome === 'AUTHENTICATED') {
      this.applySessionCookies(res, result.issuedSession);
      appendSetCookie(
        res,
        serializeCookie(this.security.operationCookieName, '', {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 0,
        }),
      );
    } else if (result.outcome === 'NEEDS_REGISTRATION_COMPLETION') {
      appendSetCookie(
        res,
        serializeCookie(
          this.security.operationCookieName,
          result.sealedRegCookie,
          {
            httpOnly: true,
            secure: this.security.cookieSecure,
            sameSite: 'Lax',
            maxAgeSeconds: 600,
          },
        ),
      );
    }

    res.statusCode = 302;
    res.setHeader(
      'Location',
      `${this.security.env.APP_ORIGIN}${result.redirectPath}`,
    );
    res.end();
  }

  @Get('session')
  getSession(@Req() req: AuthenticatedRequestContext) {
    return this.authService.getCurrentSession(req);
  }

  @PublicRoute()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<void> {
    const cookies = parseCookieHeader(req.headers.cookie);
    await this.authService.logout(cookies[this.security.sessionCookieName]);
    appendSetCookie(
      res,
      serializeCookie(this.security.sessionCookieName, '', {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 0,
      }),
    );
  }

  @Post('reauthenticate')
  @HttpCode(200)
  async reauthenticate(
    @Body(new SchemaValidationPipe(reauthenticateRequestSchema))
    body: ReauthenticateRequest,
    @Req() req: AuthenticatedRequestContext,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    const result = await this.authService.reauthenticateLocal(
      req,
      body.password,
    );
    this.applySessionCookies(res, result.issuedSession);
    return result.response;
  }

  @Get('google/reauthenticate')
  async googleReauthenticate(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
    @Res() res: ServerResponse,
  ): Promise<void> {
    if (oauthError) {
      appendSetCookie(
        res,
        serializeCookie(this.security.operationCookieName, '', {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 0,
        }),
      );
      const safeStatus =
        oauthError === 'access_denied' ? 'cancelled' : 'failed';
      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${this.security.env.APP_ORIGIN}/dashboard?reauth=${safeStatus}`,
      );
      res.end();
      return;
    }

    if (code && state) {
      const cookies = parseCookieHeader(req.headers.cookie);
      const result = await this.authService.completeGoogleReauthentication({
        req,
        code,
        state,
        sealedCookie: cookies[this.security.operationCookieName],
      });
      this.applySessionCookies(res, result.issuedSession);
      appendSetCookie(
        res,
        serializeCookie(this.security.operationCookieName, '', {
          httpOnly: true,
          secure: this.security.cookieSecure,
          sameSite: 'Lax',
          maxAgeSeconds: 0,
        }),
      );
      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${this.security.env.APP_ORIGIN}${result.redirectPath}`,
      );
      res.end();
      return;
    }

    const { redirectUrl, sealedStateCookie } =
      await this.authService.startGoogleReauthentication(req);
    appendSetCookie(
      res,
      serializeCookie(this.security.operationCookieName, sealedStateCookie, {
        httpOnly: true,
        secure: this.security.cookieSecure,
        sameSite: 'Lax',
        maxAgeSeconds: 300,
      }),
    );
    res.statusCode = 302;
    res.setHeader('Location', redirectUrl);
    res.end();
  }

  private applySessionCookies(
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
    res.setHeader('x-csrf-token', issued.csrfToken);
  }
}
