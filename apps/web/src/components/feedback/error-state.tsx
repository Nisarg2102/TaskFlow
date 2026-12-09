import { Button } from '../ui/button';

export function ErrorState({
  title = 'Unable to load this section',
  message,
  requestId,
  onRetry,
}: {
  readonly title?: string;
  readonly message: string;
  readonly requestId?: string;
  readonly onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-[4px] border border-red-200 bg-red-50 p-5 text-[#1a1c1e]"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-red-900">{title}</h2>
        <p className="text-sm text-red-800">{message}</p>
        {requestId ? (
          <p className="font-mono text-xs text-red-700">
            Reference ID: {requestId}
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <div>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </div>
  );
}
