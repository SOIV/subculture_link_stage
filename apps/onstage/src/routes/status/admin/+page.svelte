<script lang="ts">
	import { enhance } from '$app/forms';
	import { COMPONENT_KEYS, INCIDENT_IMPACTS, INCIDENT_STATUSES, NOTICE_KINDS } from 'status-core';
	import StatusIcon from '$lib/components/status/StatusIcon.svelte';
	import { t } from '$lib/i18n';
	import { BODY_MAX, TITLE_MAX, toKstInput } from '$lib/status/admin-forms';
	import { formatAgo, formatDateTime } from '$lib/status/format';
	import { impactTone, levelTone, stateTone, toneBadge, toneStripe } from '$lib/status/tone';
	import type { PageProps } from './$types';

	/*
	 * 관리 페이지 — 오너만 쓰므로 한국어로만 둔다(화면 문구는 사전에 넣지 않음).
	 * 영향도·상태·구성 요소 이름은 공개 페이지와 같은 사전 값을 그대로 보여 준다.
	 * 장애·공지 글은 한국어로 쓴다(공개 페이지 en·ja에는 "한국어로만" 안내가 붙는다).
	 */
	let { data, form }: PageProps = $props();

	let drafts = $derived(data.incidents.filter((i) => !i.published));
	let open = $derived(data.incidents.filter((i) => i.published && i.status !== 'resolved'));
	let resolved = $derived(data.incidents.filter((i) => i.published && i.status === 'resolved'));

	const input =
		'w-full rounded-lg border border-zinc-900/[0.12] bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 sm:text-sm dark:border-white/[0.12] dark:bg-zinc-950 dark:text-zinc-100';
	const label = 'block text-sm font-medium text-zinc-800 dark:text-zinc-200';
	const button =
		'inline-flex h-10 items-center rounded-lg bg-violet-600 px-4 text-sm font-medium text-white transition-colors hover:bg-violet-700 disabled:opacity-60';
	const secondary =
		'inline-flex h-10 items-center rounded-lg border border-zinc-900/[0.12] px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-white/[0.12] dark:text-zinc-200 dark:hover:bg-white/5';
	const danger =
		'inline-flex h-10 items-center rounded-lg border border-rose-600/40 px-3 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-500/10';
	const card =
		'rounded-2xl border border-zinc-900/[0.08] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-zinc-900 dark:shadow-none';
	const heading = 'font-display text-xl font-semibold text-zinc-900 dark:text-zinc-50';

	let busy = $state(false);
	const submit = (confirmText?: string) => {
		return ({ cancel }: { cancel: () => void }) => {
			if (confirmText && !confirm(confirmText)) {
				cancel();
				return;
			}
			busy = true;
			return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
				await update();
				busy = false;
			};
		};
	};
</script>

<svelte:head>
	<title>상태 관리(비상용) · SCLS Onstage</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
	<header
		class="border-b border-zinc-900/[0.08] bg-white dark:border-white/[0.08] dark:bg-zinc-900"
	>
		<div class="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
			<p class="font-display font-semibold">
				상태 관리 <span class="text-sm font-normal text-zinc-500 dark:text-zinc-400">비상용</span>
			</p>
			<div class="flex items-center gap-4 text-sm">
				{#if data.admin?.email}
					<span class="text-zinc-500 max-sm:hidden dark:text-zinc-400">{data.admin.email}</span>
				{/if}
				<a href="/status" class="font-medium text-violet-700 hover:underline dark:text-violet-300">
					공개 페이지 →
				</a>
			</div>
		</div>
	</header>

	<main class="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
		<!-- 평소 관리는 Backstage '서비스 상태 관리'(SCLS API → /api/status/manage)에서 한다. 같은 D1을 쓴다. -->
		<p class="text-sm text-zinc-600 dark:text-zinc-400">
			평소에는 Backstage의 '서비스 상태 관리'에서 관리해요. 이 페이지는 API나 Backstage가 멈췄을 때
			쓰는 비상용이에요(같은 기록을 바꿔요).
		</p>
		{#if form?.errors}
			<div
				role="alert"
				class="rounded-xl border border-rose-600/30 bg-rose-50 p-4 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200"
			>
				<ul class="list-disc pl-5">
					{#each form.errors as message (message)}<li>{message}</li>{/each}
				</ul>
			</div>
		{:else if form?.done}
			<p
				role="status"
				class="rounded-xl border border-emerald-600/30 bg-emerald-50 p-4 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200"
			>
				저장했어요.
			</p>
		{/if}

		<!-- 지금 상태 -->
		<section class="{card} space-y-3">
			<div class="flex flex-wrap items-center gap-3">
				<StatusIcon tone={levelTone[data.overview.overall]} size="lg" />
				<div>
					<p class="text-lg font-semibold">{t('ko', `status.overall.${data.overview.overall}`)}</p>
					<p class="text-sm text-zinc-500 dark:text-zinc-400">
						{data.overview.lastCheckAt !== null
							? `마지막 확인 ${formatAgo('ko', data.overview.lastCheckAt, data.now)}`
							: '체커 기록 없음 — 체커 Worker를 배포했는지 확인'}
						{#if data.overview.lastCheckAt !== null && !data.overview.checkerFresh}
							· 체커가 3분 넘게 돌지 않았어요
						{/if}
					</p>
				</div>
			</div>
			<ul class="flex flex-wrap gap-2 text-xs">
				{#each data.overview.components as component (component.key)}
					<li
						class="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium {toneBadge[
							stateTone[component.state]
						]}"
					>
						{t('ko', `status.component.${component.key}`)}
						· {t('ko', `status.componentState.${component.state}`)}
						{#if component.responseMs !== null}· {component.responseMs}ms{/if}
					</li>
				{/each}
			</ul>
		</section>

		<!-- 새 장애 -->
		<section class={card}>
			<h2 class={heading}>새 장애</h2>
			<form method="POST" action="?/createIncident" use:enhance={submit()} class="mt-4 space-y-4">
				<div>
					<label class={label} for="new-title">제목</label>
					<input id="new-title" name="title" required maxlength={TITLE_MAX} class="{input} mt-1" />
				</div>
				<div class="grid gap-4 sm:grid-cols-3">
					<div>
						<label class={label} for="new-impact">영향도</label>
						<select id="new-impact" name="impact" class="{input} mt-1">
							{#each INCIDENT_IMPACTS as impact (impact)}
								<option value={impact}>{t('ko', `status.impact.${impact}`)}</option>
							{/each}
						</select>
					</div>
					<div>
						<label class={label} for="new-status">상태</label>
						<select id="new-status" name="status" class="{input} mt-1">
							{#each INCIDENT_STATUSES as status (status)}
								<option value={status}>{t('ko', `status.incidentStatus.${status}`)}</option>
							{/each}
						</select>
					</div>
					<div>
						<label class={label} for="new-started">시작 (한국 시간, 비우면 지금)</label>
						<input id="new-started" name="startedAt" type="datetime-local" class="{input} mt-1" />
					</div>
				</div>
				<fieldset>
					<legend class={label}>영향 구성 요소</legend>
					<div class="mt-1 flex flex-wrap gap-x-4 gap-y-2">
						{#each COMPONENT_KEYS as key (key)}
							<label class="inline-flex min-h-10 items-center gap-2 text-sm">
								<input type="checkbox" name="components" value={key} class="size-4" />
								{t('ko', `status.component.${key}`)}
							</label>
						{/each}
					</div>
				</fieldset>
				<div>
					<label class={label} for="new-body">첫 진행 글</label>
					<textarea
						id="new-body"
						name="body"
						required
						rows="4"
						maxlength={BODY_MAX}
						class="{input} mt-1"></textarea>
					<p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
						빈 줄 = 문단, `- ` = 목록, **굵게**, [글자](https://…) 링크, 주소는 자동 링크. HTML은
						글자 그대로 보여요.
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-4">
					<label class="inline-flex min-h-10 items-center gap-2 text-sm">
						<input type="checkbox" name="publish" class="size-4" /> 바로 공개
					</label>
					<button class={button} disabled={busy}>만들기</button>
				</div>
			</form>
		</section>

		<!-- 장애 목록 -->
		{#snippet incidentList(title: string, list: typeof data.incidents, empty: string)}
			<section>
				<h2 class={heading}>
					{title} <span class="text-zinc-400">{list.length}</span>
				</h2>
				{#if list.length === 0}
					<p class="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{empty}</p>
				{/if}
				<div class="mt-4 space-y-4">
					{#each list as incident (incident.id)}
						{@const tone = impactTone[incident.impact]}
						<article
							class="{card} relative overflow-hidden pl-6 before:absolute before:inset-y-0 before:left-0 before:w-1 {toneStripe[
								tone
							]}"
						>
							<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
								<span class="text-zinc-400">#{incident.id}</span>
								<span
									class="rounded-md px-2 py-0.5 {incident.published
										? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
										: 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300'}"
								>
									{incident.published ? '공개' : '초안'}
								</span>
								{#if incident.auto}
									<span
										class="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
									>
										자동
									</span>
								{/if}
								<span class="rounded-md px-2 py-0.5 {toneBadge[tone]}">
									{t('ko', `status.impact.${incident.impact}`)}
								</span>
								<span
									class="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
								>
									{t('ko', `status.incidentStatus.${incident.status}`)}
								</span>
							</div>
							<h3 class="mt-2 text-lg font-semibold">{incident.title}</h3>
							<p class="text-sm text-zinc-500 dark:text-zinc-400">
								{formatDateTime('ko', incident.startedAt)} 시작
								{#if incident.resolvedAt}· {formatDateTime('ko', incident.resolvedAt)} 해결{/if}
								{#if incident.components.length}
									· {incident.components.map((k) => t('ko', `status.component.${k}`)).join(', ')}
								{/if}
							</p>

							<ol
								class="mt-3 space-y-2 border-l border-zinc-900/[0.08] pl-4 text-sm dark:border-white/[0.1]"
							>
								{#each incident.updates as update (update.id)}
									<li>
										<p class="font-medium">
											{t('ko', `status.incidentStatus.${update.status}`)}
											<span class="font-normal text-zinc-500 dark:text-zinc-400">
												· {formatDateTime('ko', update.createdAt)}
											</span>
										</p>
										<p class="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
											{update.body}
										</p>
									</li>
								{/each}
							</ol>

							<!-- 진행 글 덧붙이기 -->
							<form
								method="POST"
								action="?/addUpdate"
								use:enhance={submit()}
								class="mt-4 space-y-2 rounded-xl bg-zinc-50 p-3 dark:bg-white/[0.04]"
							>
								<input type="hidden" name="id" value={incident.id} />
								<div class="flex flex-wrap items-center gap-2">
									<label class="text-sm font-medium" for="status-{incident.id}">진행 글</label>
									<select id="status-{incident.id}" name="status" class="{input} w-auto">
										{#each INCIDENT_STATUSES as status (status)}
											<option value={status} selected={status === incident.status}>
												{t('ko', `status.incidentStatus.${status}`)}
											</option>
										{/each}
									</select>
								</div>
								<textarea
									name="body"
									required
									rows="2"
									maxlength={BODY_MAX}
									aria-label="진행 글 본문"
									placeholder="무엇이 바뀌었는지. 해결이면 상태를 '해결'로."
									class={input}></textarea>
								<button class={secondary} disabled={busy}>덧붙이기</button>
							</form>

							<div class="mt-3 flex flex-wrap items-center gap-2">
								{#if incident.published}
									<form method="POST" action="?/unpublish" use:enhance={submit('공개를 거둘까요?')}>
										<input type="hidden" name="id" value={incident.id} />
										<button class={secondary} disabled={busy}>공개 거두기</button>
									</form>
								{:else}
									<form method="POST" action="?/publish" use:enhance={submit()}>
										<input type="hidden" name="id" value={incident.id} />
										<button class={button} disabled={busy}>공개하기</button>
									</form>
									<form
										method="POST"
										action="?/deleteDraft"
										use:enhance={submit('이 초안을 지울까요? 되돌릴 수 없어요.')}
									>
										<input type="hidden" name="id" value={incident.id} />
										<button class={danger} disabled={busy}>초안 지우기</button>
									</form>
								{/if}
							</div>

							<!-- 제목·영향도 고치기 -->
							<details class="mt-3">
								<summary
									class="cursor-pointer text-sm font-medium text-violet-700 dark:text-violet-300"
								>
									제목·영향도 고치기
								</summary>
								<form
									method="POST"
									action="?/editIncident"
									use:enhance={submit()}
									class="mt-3 space-y-3"
								>
									<input type="hidden" name="id" value={incident.id} />
									<input
										name="title"
										required
										maxlength={TITLE_MAX}
										value={incident.title}
										aria-label="제목"
										class={input}
									/>
									<div class="grid gap-3 sm:grid-cols-2">
										<select name="impact" aria-label="영향도" class={input}>
											{#each INCIDENT_IMPACTS as impact (impact)}
												<option value={impact} selected={impact === incident.impact}>
													{t('ko', `status.impact.${impact}`)}
												</option>
											{/each}
										</select>
										<input
											name="startedAt"
											type="datetime-local"
											aria-label="시작 (한국 시간)"
											value={toKstInput(incident.startedAt)}
											class={input}
										/>
									</div>
									<div class="flex flex-wrap gap-x-4 gap-y-2">
										{#each COMPONENT_KEYS as key (key)}
											<label class="inline-flex min-h-10 items-center gap-2 text-sm">
												<input
													type="checkbox"
													name="components"
													value={key}
													checked={incident.components.includes(key)}
													class="size-4"
												/>
												{t('ko', `status.component.${key}`)}
											</label>
										{/each}
									</div>
									<button class={secondary} disabled={busy}>저장</button>
								</form>
							</details>
						</article>
					{/each}
				</div>
			</section>
		{/snippet}

		{@render incidentList(
			'초안',
			drafts,
			'초안이 없어요. 체커가 장애를 감지하면 여기에 초안이 생겨요.'
		)}
		{@render incidentList('진행 중 (공개)', open, '진행 중인 장애가 없어요.')}
		{@render incidentList('해결됨 (공개)', resolved, '해결된 기록이 없어요.')}

		<!-- 공지 -->
		<section class={card}>
			<h2 class={heading}>새 공지</h2>
			<form method="POST" action="?/createNotice" use:enhance={submit()} class="mt-4 space-y-4">
				<div class="grid gap-4 sm:grid-cols-3">
					<div>
						<label class={label} for="notice-kind">종류</label>
						<select id="notice-kind" name="kind" class="{input} mt-1">
							{#each NOTICE_KINDS as kind (kind)}
								<option value={kind}>{t('ko', `status.noticeKind.${kind}`)}</option>
							{/each}
						</select>
					</div>
					<div>
						<label class={label} for="notice-start">표시 시작 (비우면 지금)</label>
						<input id="notice-start" name="startsAt" type="datetime-local" class="{input} mt-1" />
					</div>
					<div>
						<label class={label} for="notice-end">표시 끝 (비우면 내릴 때까지)</label>
						<input id="notice-end" name="endsAt" type="datetime-local" class="{input} mt-1" />
					</div>
				</div>
				<div>
					<label class={label} for="notice-title">제목</label>
					<input
						id="notice-title"
						name="title"
						required
						maxlength={TITLE_MAX}
						class="{input} mt-1"
					/>
				</div>
				<div>
					<label class={label} for="notice-body">본문 (선택)</label>
					<textarea id="notice-body" name="body" rows="3" maxlength={BODY_MAX} class="{input} mt-1"
					></textarea>
				</div>
				<button class={button} disabled={busy}>올리기</button>
			</form>
		</section>

		<section>
			<h2 class={heading}>공지 목록</h2>
			{#if data.notices.length === 0}
				<p class="mt-2 text-sm text-zinc-500 dark:text-zinc-400">공지가 없어요.</p>
			{/if}
			<ul class="mt-4 space-y-3">
				{#each data.notices as notice (notice.id)}
					{@const live =
						notice.startsAt <= data.now && (notice.endsAt === null || notice.endsAt > data.now)}
					<li class="{card} flex flex-wrap items-start justify-between gap-4">
						<div class="min-w-0">
							<p class="text-xs font-medium">
								<span class={live ? 'text-emerald-700 dark:text-emerald-300' : 'text-zinc-500'}>
									{live ? '표시 중' : '표시 안 함'}
								</span>
								<span class="text-zinc-500">· {t('ko', `status.noticeKind.${notice.kind}`)}</span>
							</p>
							<p class="mt-1 font-semibold">{notice.title}</p>
							<p class="text-sm text-zinc-500 dark:text-zinc-400">
								{formatDateTime('ko', notice.startsAt)} ~ {notice.endsAt
									? formatDateTime('ko', notice.endsAt)
									: '내릴 때까지'}
							</p>
							{#if notice.body}
								<p class="mt-2 text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
									{notice.body}
								</p>
							{/if}
						</div>
						<div class="flex gap-2">
							{#if live}
								<form method="POST" action="?/endNotice" use:enhance={submit()}>
									<input type="hidden" name="id" value={notice.id} />
									<button class={secondary} disabled={busy}>내리기</button>
								</form>
							{/if}
							<form method="POST" action="?/deleteNotice" use:enhance={submit('공지를 지울까요?')}>
								<input type="hidden" name="id" value={notice.id} />
								<button class={danger} disabled={busy}>지우기</button>
							</form>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	</main>
</div>
