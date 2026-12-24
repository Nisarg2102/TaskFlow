import { PolicyDetails } from '../policy-details';

export const metadata = { title: 'Terms of Service | TaskFlow' };

export default function TermsOfService() {
  return (
    <>
      <h1>Terms of Service</h1>
      <PolicyDetails />
      <p>
        These terms apply when you register for or use TaskFlow to manage work
        for your organization. If you cannot follow these terms, contact your
        administrator before using the service.
      </p>
      <h2>Access and account security</h2>
      <p>
        Use accurate information and only your own account. Registration
        requires organizational approval. Signing in with Google does not grant
        additional permissions. Keep passwords and verification codes private
        and report suspected misuse promptly.
      </p>
      <h2>Responsible use</h2>
      <p>
        Use TaskFlow only for authorized work. Do not bypass access controls,
        impersonate others, disrupt the service or share information you lack
        permission to disclose. Follow your organization’s confidentiality rules
        when entering employee or client details.
      </p>
      <h2>Tasks and communications</h2>
      <p>
        Check the recipient, deadline and task details before assigning or
        transferring work. Authorized colleagues may read shared queries. Check
        submissions carefully before accepting them. Completed tasks cannot be
        edited, reopened or deleted.
      </p>
      <p>
        Chat messages expire within 24 hours. Keep decisions needed for future
        review in the appropriate task record. Check your tasks directly because
        alerts and email may be delayed.
      </p>
      <h2>Availability and account changes</h2>
      <p>
        Maintenance and service interruptions may temporarily affect access.
        Your organization manages roles and may withdraw access or reassign
        responsibilities. Work history may remain after your account is removed.
        See the Privacy Policy below for details.
      </p>
    </>
  );
}
