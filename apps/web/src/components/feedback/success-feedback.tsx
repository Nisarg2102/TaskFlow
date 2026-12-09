export function SuccessFeedback({
  message,
}: {
  readonly message: string | null | undefined;
}) {
  return (
    <div role="status" aria-live="polite" className="min-h-0">
      {message ? (
        <div className="rounded-[4px] border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-[#15803d]">
          {message}
        </div>
      ) : null}
    </div>
  );
}
