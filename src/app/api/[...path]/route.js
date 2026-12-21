import { createApi, getDb } from '../../../../server/src/app.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

let api;
const handle = (request) => (api ??= createApi(getDb()))(request);

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
