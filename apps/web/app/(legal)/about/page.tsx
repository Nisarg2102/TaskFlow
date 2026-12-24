export const metadata = { title: 'About TaskFlow' };

export default function AboutTaskFlow() {
  return (
    <>
      <h1>About TaskFlow</h1>
      <p>
        TaskFlow is a workplace application for assigning tasks, coordinating
        deadlines and reviewing completed work. Employees can see who is
        responsible for a task and what needs to happen next.
      </p>
      <h2>From assignment to review</h2>
      <p>
        Teams can assign work, raise questions on a task and submit results for
        review. The person managing the task can accept the work or return it
        with instructions. Authorized supervisors can check workloads and review
        the history of completed tasks.
      </p>
      <h2>Access and Google sign-in</h2>
      <p>
        Access is for approved employees. You can use an existing password or
        choose Google sign-in. TaskFlow uses your Google account identifier,
        name and verified email address to identify you and help you register or
        sign in. Connecting Google never grants additional permissions.
      </p>
    </>
  );
}
