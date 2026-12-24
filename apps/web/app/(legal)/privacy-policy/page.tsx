import { PolicyDetails } from '../policy-details';

export const metadata = { title: 'Privacy Policy | TaskFlow' };

export default function PrivacyPolicy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <PolicyDetails />
      <p>
        TaskFlow helps your organization assign work, answer questions and
        review completed tasks. This policy explains how the workspace handles
        information about applicants and employees.
      </p>
      <h2>Account and work information</h2>
      <p>
        We use your name, email address, requested role and registration
        decisions to manage access. We store password hashes for local accounts
        and use session cookies, verification records and security logs to
        authenticate users and protect accounts.
      </p>
      <p>
        We process task details, assignments, deadlines, queries, replies,
        completion records and activity times to coordinate work, show workload
        and send notifications. Personal reminders are private to their creator.
      </p>
      <h2>Sign in with Google</h2>
      <p>
        If you choose Google, we request basic profile information, including
        your name, verified email address and Google account identifier. We use
        these details for registration, sign-in, account linking and identity
        checks. For a linked account, we store Google’s issuer and account
        identifier with your TaskFlow account. We do not request access to your
        Gmail messages, contacts or Drive files.
      </p>
      <p>
        You can remove TaskFlow’s access in your Google Account settings. This
        does not delete your TaskFlow account or its work records. Contact your
        administrator before removing access if Google is your only sign-in
        method.
      </p>
      <h2>Who can see your data</h2>
      <p>
        Authorized employees and supervisors can see task records and shared
        queries according to their roles and responsibilities. Registration
        reviewers can see applicant details. Direct chats are for the two
        participants.
      </p>
      <p>
        Vercel and Render handle application requests, Neon stores workspace
        data, and Resend processes recipient addresses and email contents for
        delivery. Cloudflare monitors service availability. Google handles
        Google sign-in when selected. We do not sell Google account data or use
        it for advertising.
      </p>
      <h2>Retention and your choices</h2>
      <p>
        Chat messages expire after 24 hours and may disappear sooner. Deleting
        an employee removes their chats for both participants. Completed tasks
        are permanent business records. Assignment and review history can remain
        after account deletion.
      </p>
      <p>
        Contact your organization to request access, correction or deletion of
        personal information. Identify the account and the information
        concerned. Your organization may need to verify your identity and
        explain which records it must retain.
      </p>
    </>
  );
}
