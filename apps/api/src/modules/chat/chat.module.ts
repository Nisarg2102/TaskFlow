import {
  Body,
  UseGuards,
  Injectable,
  type ExecutionContext,
  Controller,
  Get,
  Header,
  HttpCode,
  Inject,
  Module,
  Post,
  Query,
} from '@nestjs/common';
import { chatRead, chatSend, chatHistory, chatSearch } from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import { ChatService } from './chat.service';
// A tab can retain its old React state after another tab changes the session cookie.
@Injectable()
class AccountMatch {
  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<{
        headers: Record<string, string | undefined>;
        actor?: AuthenticatedActor;
      }>();
    const expected = request.headers['x-chat-account'];
    return expected === undefined || expected === request.actor?.accountId;
  }
}
@UseGuards(AccountMatch)
@Controller('chat')
@RequiredRoles('ADMIN', 'HEAD', 'HOD', 'MEMBER')
class ChatController {
  constructor(@Inject(ChatService) private service: ChatService) {}
  @Get('employees')
  @Header('Cache-Control', 'private, no-store')
  directory(
    @CurrentAccount() a: AuthenticatedActor,
    @Query(new SchemaValidationPipe(chatSearch)) q: typeof chatSearch._output,
  ) {
    return this.service.directory(a, q.search);
  }
  @Get('conversations')
  @Header('Cache-Control', 'private, no-store')
  recent(@CurrentAccount() a: AuthenticatedActor) {
    return this.service.list(a, false);
  }
  @Get('unread')
  @Header('Cache-Control', 'private, no-store')
  unread(@CurrentAccount() a: AuthenticatedActor) {
    return this.service.list(a, true);
  }
  @Get('messages')
  @Header('Cache-Control', 'private, no-store')
  history(
    @CurrentAccount() a: AuthenticatedActor,
    @Query(new SchemaValidationPipe(chatHistory)) q: typeof chatHistory._output,
  ) {
    return this.service.history(a, q.peer, q.before);
  }
  @Post('messages')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  send(
    @CurrentAccount() a: AuthenticatedActor,
    @Body(new SchemaValidationPipe(chatSend)) b: typeof chatSend._output,
  ) {
    return this.service.send(a, b.peer, b.text, b.retry);
  }
  @Post('read')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  read(
    @CurrentAccount() a: AuthenticatedActor,
    @Body(new SchemaValidationPipe(chatRead)) b: typeof chatRead._output,
  ) {
    return this.service.read(a, b.peer, b.ids);
  }
}
@Module({ controllers: [ChatController], providers: [ChatService] })
export class ChatModule {}
