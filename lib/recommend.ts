// 규칙 기반 추천 엔진
// API 없이도 100% 작동하는 그만미루의 핵심 로직.
// AI(Gemini)는 이 엔진의 결과를 받아 "말투만" 다듬는 보조 역할.

import type { Todo } from "./storage";

/* ── 1. 사용자 메시지 파싱 ───────────────────────── */

export type ParsedContext = {
  fatigue: "low" | "mid" | "high"; // 피로도
  availableMinutes: number; // 가용 시간 (분)
  mood: "stressed" | "neutral" | "energetic"; // 감정 상태
};

// "나 지금 2시간 있고 좀 피곤해" 같은 자연어에서 컨텍스트 추출
export function parseUserMessage(message: string): ParsedContext {
  const msg = message.toLowerCase();

  /* 피로도 추출 */
  let fatigue: ParsedContext["fatigue"] = "mid";
  if (
    /피곤|지쳐|지침|힘들|졸려|졸림|기운\s*없|무기력|번아웃|탈진/.test(msg)
  ) {
    fatigue = "high";
  } else if (/괜찮|쌩쌩|개운|상쾌|기운\s*나|에너지|할\s*만/.test(msg)) {
    fatigue = "low";
  }

  /* 감정 상태 추출 */
  let mood: ParsedContext["mood"] = "neutral";
  if (/스트레스|짜증|답답|불안|초조|걱정|머리\s*아프/.test(msg)) {
    mood = "stressed";
  } else if (/신나|의욕|열정|집중\s*잘|컨디션\s*좋|달릴/.test(msg)) {
    mood = "energetic";
  }

  /* 가용 시간 추출 (기본 60분) */
  let availableMinutes = 60;
  // "2시간", "1시간 반", "30분", "1시간30분" 등
  const hourMatch = msg.match(/(\d+)\s*시간/);
  const halfHour = /시간\s*반|시간\s*30/.test(msg);
  const minMatch = msg.match(/(\d+)\s*분/);

  if (hourMatch) {
    availableMinutes = parseInt(hourMatch[1], 10) * 60;
    if (halfHour) availableMinutes += 30;
    // "1시간 30분"처럼 분이 따로 명시된 경우
    if (minMatch && !halfHour) {
      availableMinutes += parseInt(minMatch[1], 10);
    }
  } else if (minMatch) {
    availableMinutes = parseInt(minMatch[1], 10);
  } else {
    // 시간 표현이 없을 때 키워드로 추정
    if (/잠깐|조금|살짝|틈|짧게/.test(msg)) availableMinutes = 20;
    else if (/여유|많이|충분|하루\s*종일/.test(msg)) availableMinutes = 180;
  }

  return { fatigue, availableMinutes, mood };
}

/* ── 2. 마감일까지 남은 일수 계산 ──────────────────── */

export function daysUntilDeadline(deadline: string | null): number | null {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dl = new Date(deadline);
  dl.setHours(0, 0, 0, 0);
  const diff = (dl.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  return Math.round(diff);
}

/* ── 3. 할 일별 점수 계산 ──────────────────────────── */

export type ScoredTodo = {
  todo: Todo;
  score: number;
  regretProbability: number;
  reasonParts: string[]; // 추천 이유 조각들
};

// 집중도별 예상 소요 시간(분) — 추천 시 가용 시간과 비교
const FOCUS_DURATION: Record<number, number> = {
  1: 15, // 가볍게
  2: 45, // 보통
  3: 90, // 깊게
};

function scoreTodo(todo: Todo, ctx: ParsedContext): ScoredTodo {
  let score = 0;
  const reasonParts: string[] = [];

  /* (a) 중요도 — 항상 가산 */
  score += todo.importance * 20; // 20 / 40 / 60
  if (todo.importance === 3) reasonParts.push("중요한 일이라");

  /* (b) 마감 임박도 */
  const dDay = daysUntilDeadline(todo.deadline);
  let regretBase = 30; // 후회 확률 기본값
  if (dDay !== null) {
    if (dDay <= 0) {
      score += 80;
      regretBase = 90;
      reasonParts.push("오늘이 마감이라");
    } else if (dDay === 1) {
      score += 55;
      regretBase = 78;
      reasonParts.push("내일이 마감이라");
    } else if (dDay <= 3) {
      score += 35;
      regretBase = 62;
      reasonParts.push(`마감까지 ${dDay}일 남아서`);
    } else if (dDay <= 7) {
      score += 15;
      regretBase = 45;
    }
  }

  /* (c) 반복 할 일 — 습관 유지 가산 */
  if (todo.repeat !== "none") {
    score += 30;
    regretBase = Math.max(regretBase, 55);
    reasonParts.push(
      todo.repeat === "daily" ? "매일 하는 루틴이라" : "매주 하는 루틴이라",
    );
  }

  /* (d) 피로도 ↔ 집중도 매칭 */
  if (ctx.fatigue === "high") {
    // 피곤할 땐 가벼운 일에 가산, 깊은 일엔 감점
    if (todo.focusLevel === 1) {
      score += 35;
      reasonParts.push("지금은 가볍게 할 수 있어서");
    } else if (todo.focusLevel === 3) {
      score -= 25;
    }
  } else if (ctx.fatigue === "low") {
    // 쌩쌩할 땐 깊은 일에 가산 (집중 잘 되는 시간 활용)
    if (todo.focusLevel === 3) {
      score += 30;
      reasonParts.push("집중 잘 되는 지금 하면 좋아서");
    }
  }

  /* (e) 감정 상태 */
  if (ctx.mood === "stressed" && todo.focusLevel === 1) {
    // 스트레스 받을 땐 단순한 일로 성취감 빠르게
    score += 25;
    reasonParts.push("부담 없이 성취감 느낄 수 있어서");
  }
  if (ctx.mood === "energetic" && todo.importance === 3) {
    score += 20;
  }

  /* (f) 가용 시간 ↔ 예상 소요 시간 매칭 */
  const needMinutes = FOCUS_DURATION[todo.focusLevel];
  if (needMinutes <= ctx.availableMinutes) {
    score += 20;
    if (ctx.availableMinutes >= needMinutes * 2) {
      reasonParts.push("지금 시간이면 충분히 끝낼 수 있어서");
    } else {
      reasonParts.push("딱 지금 시간에 맞아서");
    }
  } else {
    // 시간이 부족하면 큰 감점 (못 끝낼 일을 추천하면 안 됨)
    score -= 30;
  }

  /* 후회 확률 보정 — 중요도가 높을수록 미루면 더 후회 */
  let regretProbability = regretBase + (todo.importance - 2) * 8;
  regretProbability = Math.max(10, Math.min(95, regretProbability));

  return { todo, score, regretProbability, reasonParts };
}

/* ── 4. 최종 추천 ─────────────────────────────────── */

export type Recommendation = {
  recommendedTodo: string;
  reason: string;
  regretProbability: number;
  isNewSuggestion: boolean;
  petMessageFallback: string; // API 실패 시 쓸 펫 메시지
  parsedContext: ParsedContext;
};

// 할 일이 하나도 없을 때 상태별로 제안할 기본 할 일
function emptySuggestion(ctx: ParsedContext): {
  todo: string;
  reason: string;
} {
  if (ctx.fatigue === "high") {
    return {
      todo: "책상 위 딱 3개만 정리하기",
      reason: "피곤할 땐 작은 것부터, 5분이면 충분해!",
    };
  }
  if (ctx.mood === "stressed") {
    return {
      todo: "오늘 할 일 3가지만 적어보기",
      reason: "머리가 복잡할 땐 일단 꺼내놓는 게 먼저야",
    };
  }
  if (ctx.availableMinutes >= 120) {
    return {
      todo: "가장 미루고 있던 일 하나 시작하기",
      reason: "시간 여유가 있을 때 큰 일을 해치우면 개운해!",
    };
  }
  return {
    todo: "지금 떠오르는 할 일 하나 등록하기",
    reason: "뭐든 하나 적어주면 내가 똑똑하게 골라줄게!",
  };
}

export function recommend(
  userMessage: string,
  activeTodos: Todo[],
): Recommendation {
  const ctx = parseUserMessage(userMessage);

  // 할 일이 없으면 상태 기반 새 제안
  if (activeTodos.length === 0) {
    const sug = emptySuggestion(ctx);
    return {
      recommendedTodo: sug.todo,
      reason: sug.reason,
      regretProbability: 35,
      isNewSuggestion: true,
      petMessageFallback: "아직 할 일이 없네! 이건 어때?",
      parsedContext: ctx,
    };
  }

  // 모든 할 일 점수화 → 최고점 선택
  const scored = activeTodos
    .map((t) => scoreTodo(t, ctx))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];

  // 추천 이유 문장 조립 (이유 조각 최대 2개)
  let reason: string;
  if (best.reasonParts.length > 0) {
    reason = best.reasonParts.slice(0, 2).join(", ") + " 추천해!";
  } else {
    reason = "지금 상황에 이게 제일 잘 맞아!";
  }

  // 피로도별 펫 메시지 (API 실패 시 폴백)
  let petMessageFallback: string;
  if (ctx.fatigue === "high") {
    petMessageFallback = "많이 피곤하구나, 그럼 이거 하나만 같이 해볼까?";
  } else if (ctx.mood === "stressed") {
    petMessageFallback = "괜찮아, 하나씩 하면 돼. 이거부터 어때?";
  } else if (ctx.fatigue === "low") {
    petMessageFallback = "컨디션 좋네! 그럼 이거 해치워버리자!";
  } else {
    petMessageFallback = "오늘은 이거 어때?";
  }

  return {
    recommendedTodo: best.todo.text,
    reason,
    regretProbability: best.regretProbability,
    isNewSuggestion: false,
    petMessageFallback,
    parsedContext: ctx,
  };
}
