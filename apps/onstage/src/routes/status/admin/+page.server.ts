/**
 * /status/admin — 장애·공지 관리. 들어오는 요청은 hooks.server.ts가 Cloudflare Access 토큰을 확인한 뒤다
 * (개발 서버에서만 건너뜀). 폼 동작은 SvelteKit이 Origin을 확인한다(다른 사이트에서 보낸 POST 거절).
 */
import { error, fail } from '@sveltejs/kit';
import {
	addIncidentUpdate,
	createIncident,
	createNotice,
	deleteDraftIncident,
	deleteNotice,
	endNotice,
	loadAllNotices,
	loadIncidents,
	setIncidentPublished,
	updateIncidentMeta
} from 'status-core';
import {
	parseId,
	parseIncidentMeta,
	parseIncidentUpdate,
	parseNewIncident,
	parseNotice
} from '$lib/status/admin-forms';
import { clearPublicStatusCache, getPublicStatus } from '$lib/status/public.server';
import type { Actions, PageServerLoad } from './$types';

function database(platform: App.Platform | undefined): D1Database {
	const db = platform?.env.DB;
	if (!db) error(503, 'D1(DB)이 아직 연결되지 않았습니다.');
	return db;
}

export const load: PageServerLoad = async ({ locals, platform, setHeaders }) => {
	const db = database(platform);
	const now = Date.now();
	clearPublicStatusCache();
	const [incidents, notices, status] = await Promise.all([
		loadIncidents(db, { publishedOnly: false, limit: 100 }),
		loadAllNotices(db, 50),
		getPublicStatus(db, now)
	]);
	setHeaders({ 'cache-control': 'no-store' });
	return {
		admin: locals.admin ?? null,
		now,
		incidents,
		notices,
		overview: {
			overall: status.overall,
			lastCheckAt: status.lastCheckAt,
			checkerFresh: status.checkerFresh,
			components: status.components.map((c) => ({
				key: c.key,
				state: c.state,
				responseMs: c.responseMs
			}))
		}
	};
};

/** 바꾼 뒤 공개 페이지에 바로 보이게 */
const changed = <T extends Record<string, unknown>>(value: T) => {
	clearPublicStatusCache();
	return value;
};

export const actions: Actions = {
	createIncident: async ({ request, platform }) => {
		const now = Date.now();
		const parsed = parseNewIncident(await request.formData(), now);
		if (!parsed.ok) return fail(400, { action: 'createIncident', errors: parsed.errors });
		const id = await createIncident(database(platform), { ...parsed.value, now });
		return changed({ action: 'createIncident', done: id });
	},

	addUpdate: async ({ request, platform }) => {
		const parsed = parseIncidentUpdate(await request.formData());
		if (!parsed.ok) return fail(400, { action: 'addUpdate', errors: parsed.errors });
		const { id, status, body } = parsed.value;
		const ok = await addIncidentUpdate(database(platform), {
			incidentId: id,
			status,
			body,
			now: Date.now()
		});
		if (!ok) return fail(404, { action: 'addUpdate', errors: ['장애를 찾을 수 없어요.'] });
		return changed({ action: 'addUpdate', done: id });
	},

	editIncident: async ({ request, platform }) => {
		const now = Date.now();
		const parsed = parseIncidentMeta(await request.formData(), now);
		if (!parsed.ok) return fail(400, { action: 'editIncident', errors: parsed.errors });
		const { id, ...rest } = parsed.value;
		const ok = await updateIncidentMeta(database(platform), id, { ...rest, now });
		if (!ok) return fail(404, { action: 'editIncident', errors: ['장애를 찾을 수 없어요.'] });
		return changed({ action: 'editIncident', done: id });
	},

	publish: async ({ request, platform }) => {
		const id = parseId(await request.formData());
		if (id === null || !(await setIncidentPublished(database(platform), id, true, Date.now()))) {
			return fail(404, { action: 'publish', errors: ['장애를 찾을 수 없어요.'] });
		}
		return changed({ action: 'publish', done: id });
	},

	unpublish: async ({ request, platform }) => {
		const id = parseId(await request.formData());
		if (id === null || !(await setIncidentPublished(database(platform), id, false, Date.now()))) {
			return fail(404, { action: 'unpublish', errors: ['장애를 찾을 수 없어요.'] });
		}
		return changed({ action: 'unpublish', done: id });
	},

	deleteDraft: async ({ request, platform }) => {
		const id = parseId(await request.formData());
		if (id === null || !(await deleteDraftIncident(database(platform), id))) {
			return fail(400, {
				action: 'deleteDraft',
				errors: ['초안(공개 안 한 것)만 지울 수 있어요.']
			});
		}
		return changed({ action: 'deleteDraft', done: id });
	},

	createNotice: async ({ request, platform }) => {
		const now = Date.now();
		const parsed = parseNotice(await request.formData(), now);
		if (!parsed.ok) return fail(400, { action: 'createNotice', errors: parsed.errors });
		const id = await createNotice(database(platform), { ...parsed.value, now });
		return changed({ action: 'createNotice', done: id });
	},

	endNotice: async ({ request, platform }) => {
		const id = parseId(await request.formData());
		if (id === null || !(await endNotice(database(platform), id, Date.now()))) {
			return fail(400, { action: 'endNotice', errors: ['이미 내린 공지예요.'] });
		}
		return changed({ action: 'endNotice', done: id });
	},

	deleteNotice: async ({ request, platform }) => {
		const id = parseId(await request.formData());
		if (id === null || !(await deleteNotice(database(platform), id))) {
			return fail(404, { action: 'deleteNotice', errors: ['공지를 찾을 수 없어요.'] });
		}
		return changed({ action: 'deleteNotice', done: id });
	}
};
