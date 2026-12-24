'use client';

import type { ProfileResponse } from '@tasky/contracts';
import { fullNameSchema } from '@tasky/contracts';
import { normalizeWhitespace } from '@tasky/utils';
import { Check, Pencil, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  formatSignInMethodLabel,
  getRoleLabel,
  parseProfileApiError,
} from './profile-helpers';

export interface PersonalInformationTabProps {
  readonly profile: ProfileResponse;
  readonly isSavingName: boolean;
  readonly onSaveName: (fullName: string) => Promise<boolean>;
}

export function PersonalInformationTab({
  profile,
  isSavingName,
  onSaveName,
}: PersonalInformationTabProps) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.fullName);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!editingName) {
      setNameDraft(profile.fullName);
    }
  }, [profile.fullName, editingName]);

  const trimmedCurrent = normalizeWhitespace(profile.fullName);
  const trimmedDraft = normalizeWhitespace(nameDraft);
  const hasChanged = trimmedDraft !== trimmedCurrent;
  const parsed = fullNameSchema.safeParse(nameDraft);
  const validationError =
    (touched || submitted) && !parsed.success
      ? (parsed.error.issues[0]?.message ?? 'Enter a valid full name.')
      : undefined;

  const canSubmit =
    editingName && hasChanged && parsed.success && !isSavingName;

  const startEditing = () => {
    setFeedback(null);
    setServerError(null);
    setTouched(false);
    setSubmitted(false);
    setNameDraft(profile.fullName);
    setEditingName(true);
  };

  const cancelEditing = () => {
    setNameDraft(profile.fullName);
    setTouched(false);
    setSubmitted(false);
    setServerError(null);
    setEditingName(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);
    setFeedback(null);

    if (!parsed.success || !hasChanged || isSavingName) {
      return;
    }

    try {
      const committed = await onSaveName(parsed.data);
      if (committed) {
        setEditingName(false);
        setTouched(false);
        setSubmitted(false);
        setFeedback('Display name updated.');
      }
    } catch (error) {
      const info = parseProfileApiError(
        error,
        'Unable to update display name.',
      );
      setServerError(info.message);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <section
        aria-label="Personal Information"
        className="rounded-[6px] border border-[#e2e2e2] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-col gap-1 border-b border-[#e2e2e2] pb-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Personal Information
            </h2>
            <p className="text-xs text-[#64748b] sm:text-sm">
              Your account details, role assignment, and authorized sign-in
              methods.
            </p>
          </div>
        </div>

        <SuccessFeedback message={feedback} />

        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Full Name with inline editing */}
          <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/60 p-4 sm:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                Full Name
              </span>
              {profile.availableActions.editName && !editingName ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                  aria-label="Edit full name"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
              ) : null}
            </div>

            {editingName ? (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-2.5 flex flex-col gap-3"
              >
                <Input
                  label="Full Name"
                  hideLabel
                  required
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (serverError) {
                      setServerError(null);
                    }
                  }}
                  onBlur={() => setTouched(true)}
                  maxLength={100}
                  error={validationError}
                  hint="Enter 1–100 characters. Changes sync across your profile header immediately."
                  autoFocus
                />

                {serverError ? (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {serverError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={isSavingName}
                    disabled={!canSubmit}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Changes
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={cancelEditing}
                    disabled={isSavingName}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-1.5 flex flex-col gap-1">
                <p
                  data-testid="personal-info-fullname"
                  className="text-base font-semibold text-[#1a1c1e]"
                >
                  {profile.fullName}
                </p>
                {!profile.availableActions.editName ? (
                  <p className="text-xs text-[#64748b]">
                    Display name edits for this role are managed by Admin or
                    Head.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {/* Current Email Address */}
          <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/60 p-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">
              Email Address
            </span>
            <p
              data-testid="personal-info-email"
              className="mt-1.5 break-all text-sm font-medium text-[#1a1c1e]"
            >
              {profile.email}
            </p>
            <p className="mt-1 text-xs text-[#64748b]">
              {profile.availableActions.changeEmail
                ? 'Read-only here. Use the Email Management tab to change your email.'
                : 'Read-only. Email updates for this role are initiated by Admin or Head.'}
            </p>
          </div>

          {/* Account Role */}
          <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/60 p-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">
              Account Role
            </span>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge variant="primary" data-testid="personal-info-role">
                {getRoleLabel(profile.role)}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-[#64748b]">
              Role permissions are governed by organization administration and
              cannot be modified here.
            </p>
          </div>

          {/* Sign-in Methods */}
          <div className="rounded-[6px] border border-[#e2e2e2] bg-[#f9f9f9]/60 p-4 sm:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">
              Sign-in Methods
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.authenticationMethods.map((method) => (
                <Badge key={method} variant="neutral">
                  {formatSignInMethodLabel(method)}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
