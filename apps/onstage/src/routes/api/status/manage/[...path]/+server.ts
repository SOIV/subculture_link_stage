/**
 * 서버 간 상태 관리 API `/api/status/manage/*` — SCLS API(관리자 엔드포인트)만 부른다.
 * 처리는 $lib/status/manage.server.ts(비밀키 STATUS_ADMIN_SECRET 확인 → D1). CORS 없음.
 */
import { handleManage } from '$lib/status/manage.server';
import type { RequestHandler } from './$types';

const handler: RequestHandler = ({ request, params, platform }) =>
	handleManage(request, {
		path: params.path,
		secret: platform?.env.STATUS_ADMIN_SECRET,
		db: platform?.env.DB
	});

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const DELETE = handler;
