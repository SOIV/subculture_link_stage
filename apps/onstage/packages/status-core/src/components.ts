/**
 * 상태 페이지 구성 요소 — 순서가 화면·요약 API의 순서다.
 * 이름은 Onstage 문구 사전(`status.component.<키>`, ko·ja·en)에 있다. 키를 더하면 사전·체커 대상도 같이.
 */
export const COMPONENT_KEYS = ['onstage', 'backstage', 'api', 'db'] as const;
export type ComponentKey = (typeof COMPONENT_KEYS)[number];

export function isComponentKey(value: unknown): value is ComponentKey {
	return (COMPONENT_KEYS as readonly unknown[]).includes(value);
}

/**
 * 이 구성 요소가 멈추면 사이트 전체가 쓸 수 없다(Onstage·Backstage 모두 API·DB를 거친다).
 * 이런 구성 요소가 다운이면 전체 단계를 '큰 장애'로 올린다.
 */
export const CORE_COMPONENTS: readonly ComponentKey[] = ['api', 'db'];
