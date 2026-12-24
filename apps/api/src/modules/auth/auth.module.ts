import { GoogleLinkService } from './google-link.service';
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleOidcService } from './google-oidc.service';
import { PasswordPolicyService } from './password-policy.service';
import { SessionResolverMiddleware } from './session-resolver.middleware';
import { SessionService } from './session.service';

@Module({
  controllers: [AuthController],
  providers: [
    GoogleLinkService,
    PasswordPolicyService,
    SessionService,
    SessionResolverMiddleware,
    GoogleOidcService,
    AuthService,
  ],
  exports: [
    PasswordPolicyService,
    SessionService,
    SessionResolverMiddleware,
    GoogleOidcService,
  ],
})
export class AuthModule {}
