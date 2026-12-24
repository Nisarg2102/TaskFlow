import { ProtectedRouteShell } from '../../../src/components/layout/protected-route-shell';
import { ChatView } from '../../../src/features/chat/chat-view';
export default function ChatPage() {
  return (
    <ProtectedRouteShell allowedRoles={['ADMIN', 'HEAD', 'HOD', 'MEMBER']}>
      <ChatView />
    </ProtectedRouteShell>
  );
}
