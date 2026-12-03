// 지도 위를 덮는 화면 요소(시트·부스 카드·칩 줄)가 가리는 폭(px). 지도 뷰어가 "실제로 보이는 칸"을 계산할 때 쓴다.
export type Insets = { top: number; right: number; bottom: number; left: number };

export const NO_INSETS: Insets = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });
