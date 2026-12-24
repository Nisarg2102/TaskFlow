import type { ChatPerson } from '@tasky/contracts';
export function Identity({
  person,
  preview,
}: {
  person: ChatPerson;
  preview?: string;
}) {
  return (
    <>
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f5dfe4] text-sm font-semibold text-[#760009]"
      >
        {person.fullName
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0])
          .join('')
          .toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block truncate text-sm">{person.fullName}</strong>
        <span className="block text-xs text-slate-600">
          {person.role === 'HEAD' ? 'HOD (Head)' : person.role}
        </span>
        {preview && (
          <span className="block truncate text-sm text-slate-700">
            {preview}
          </span>
        )}
      </span>
    </>
  );
}
