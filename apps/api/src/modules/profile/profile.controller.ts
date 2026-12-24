import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  changePasswordRequestSchema,
  demoPasswordChangeSchema,
  passwordOtpVerifySchema,
  emailChangeVerifyRequestSchema,
  initiateEmailChangeRequestSchema,
  resourceIdSchema,
  updateProfileNameRequestSchema,
  type ChangePasswordRequest,
  type EmailChangeVerifyRequest,
  type InitiateEmailChangeRequest,
  type UpdateProfileNameRequest,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequireReauthentication } from '../../common/decorators/require-reauth.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { ProfileService, demoPasswordMode } from './profile.service';

@Controller('profile')
@RequiredSessionScope('EMPLOYEE')
export class ProfileController {
  constructor(
    @Inject(ProfileService) private readonly profileService: ProfileService,
  ) {}

  @Get()
  getMyProfile(@CurrentAccount() actor: AuthenticatedActor) {
    return this.profileService.getMyProfile(actor);
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @Patch('name')
  updateOwnName(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(new SchemaValidationPipe(updateProfileNameRequestSchema))
    body: UpdateProfileNameRequest,
  ) {
    return this.profileService.updateOwnName({
      actor,
      fullName: body.fullName,
      expectedVersion: body.expectedVersion,
    });
  }

  @Post('password/otp')
  @HttpCode(200)
  sendPasswordOtp(@CurrentAccount() actor: AuthenticatedActor) {
    return this.profileService.sendPasswordOtp(actor);
  }
  @Post('password/verify')
  @HttpCode(200)
  verifyPasswordOtp(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(new SchemaValidationPipe(passwordOtpVerifySchema))
    body: { challengeId: string; otp: string },
  ) {
    return this.profileService.verifyPasswordOtp(
      actor,
      body.challengeId,
      body.otp,
    );
  }
  @RequireReauthentication(demoPasswordMode)
  @Post('password/change')
  @HttpCode(200)
  changeOwnPassword(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(
      new SchemaValidationPipe<ChangePasswordRequest>(
        demoPasswordMode
          ? demoPasswordChangeSchema
          : changePasswordRequestSchema,
      ),
    )
    body: ChangePasswordRequest,
  ) {
    return this.profileService.changeOwnPassword({
      actor,
      ...body,
    });
  }

  @RequiredRoles('ADMIN', 'HEAD')
  @RequireReauthentication()
  @Post('email-change')
  @HttpCode(201)
  initiateOwnEmailChange(
    @CurrentAccount() actor: AuthenticatedActor,
    @Body(new SchemaValidationPipe(initiateEmailChangeRequestSchema))
    body: InitiateEmailChangeRequest,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
  ) {
    return this.profileService.initiateOwnEmailChange({
      actor,
      newEmail: body.newEmail,
      expectedVersion: body.expectedVersion,
      idempotencyKey,
    });
  }

  @Get('email-change')
  getPendingEmailChange(@CurrentAccount() actor: AuthenticatedActor) {
    return this.profileService.getPendingEmailChange(actor);
  }

  @Post('email-change/:changeId/otp')
  @HttpCode(200)
  resendEmailChangeOtp(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('changeId') changeId: string,
  ) {
    const parsed = resourceIdSchema.safeParse(changeId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.profileService.resendEmailChangeOtp(actor, parsed.data);
  }

  @Post('email-change/:changeId/verify')
  @HttpCode(200)
  verifyEmailChange(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('changeId') changeId: string,
    @Body(new SchemaValidationPipe(emailChangeVerifyRequestSchema))
    body: EmailChangeVerifyRequest,
  ) {
    const parsed = resourceIdSchema.safeParse(changeId);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return this.profileService.verifyEmailChangeOtp(
      actor,
      parsed.data,
      body.otp,
    );
  }
}
