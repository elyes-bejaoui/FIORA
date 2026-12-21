import { serveUpload } from '../../../../server/src/uploads.js';

export const dynamic = 'force-dynamic';

export const GET = async (request, { params }) => serveUpload((await params).name);
