import { taskListProxy } from '../../../../src/server/task-list-proxy';

export const config = { api: { bodyParser: false } };
export default taskListProxy('/api/v1/tasks/my');
