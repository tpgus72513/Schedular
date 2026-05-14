// 클라이언트 사이드 상태 저장 헬퍼
// 백엔드 없이 데모 작동시키기 위함 (실제 출시 시엔 DB로 교체)

export type Importance = 1 | 2 | 3; // 1 낮음 / 2 보통 / 3 높음
export type FocusLevel = 1 | 2 | 3; // 1 가볍게 / 2 보통 / 3 깊게
export type RepeatType = "none" | "daily" | "weekly";

export type Todo = {
  id: string;
  text: string;
  importance: Importance;
  focusLevel: FocusLevel;
  repeat: RepeatType;
  deadline: string | null; // "2026-05-20" 형식, 없으면 null
  completed: boolean;
  createdAt: number;
  lastCompletedAt: number | null; // 반복 할 일이 마지막으로 완료된 시각
};

export type PetState = {
  name: string;
  level: number;
  exp: number; // 0~100, 100 도달 시 레벨업
  completedCount: number;
};

const PET_KEY = "geumanmiru.pet";
const TODOS_KEY = "geumanmiru.todos";

export function getPet(): PetState | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(PET_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function savePet(pet: PetState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PET_KEY, JSON.stringify(pet));
}

export function getTodos(): Todo[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(TODOS_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw) as Todo[];
  // 구버전 데이터 호환 (필드 없으면 기본값 채움)
  return parsed.map((t) => ({
    id: t.id,
    text: t.text,
    importance: t.importance ?? 2,
    focusLevel: t.focusLevel ?? 2,
    repeat: t.repeat ?? "none",
    deadline: t.deadline ?? null,
    completed: t.completed ?? false,
    createdAt: t.createdAt ?? Date.now(),
    lastCompletedAt: t.lastCompletedAt ?? null,
  }));
}

export function saveTodos(todos: Todo[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TODOS_KEY, JSON.stringify(todos));
}

export type NewTodoInput = {
  text: string;
  importance?: Importance;
  focusLevel?: FocusLevel;
  repeat?: RepeatType;
  deadline?: string | null;
};

export function addTodo(input: NewTodoInput): Todo[] {
  const todos = getTodos();
  const newTodo: Todo = {
    id: crypto.randomUUID(),
    text: input.text,
    importance: input.importance ?? 2,
    focusLevel: input.focusLevel ?? 2,
    repeat: input.repeat ?? "none",
    deadline: input.deadline ?? null,
    completed: false,
    createdAt: Date.now(),
    lastCompletedAt: null,
  };
  const updated = [newTodo, ...todos];
  saveTodos(updated);
  return updated;
}

export function getOrCreatePet(): PetState {
  return (
    getPet() || {
      name: "미루",
      level: 1,
      exp: 0,
      completedCount: 0,
    }
  );
}

export function completeTodoAndGrow(todoId: string): {
  todos: Todo[];
  pet: PetState;
  leveledUp: boolean;
} {
  const todos = getTodos();
  const target = todos.find((t) => t.id === todoId);

  let updatedTodos: Todo[];
  if (target && target.repeat !== "none") {
    // 반복 할 일은 삭제하지 않고 "오늘 완료" 표시만 갱신 (내일/다음주 다시 등장)
    updatedTodos = todos.map((t) =>
      t.id === todoId ? { ...t, lastCompletedAt: Date.now() } : t,
    );
  } else {
    // 일반 할 일은 completed 처리
    updatedTodos = todos.map((t) =>
      t.id === todoId ? { ...t, completed: true } : t,
    );
  }
  saveTodos(updatedTodos);

  const pet = getOrCreatePet();

  // 할 일 완료 시 경험치 +25
  let newExp = pet.exp + 25;
  let newLevel = pet.level;
  let leveledUp = false;

  if (newExp >= 100) {
    newLevel += 1;
    newExp = newExp - 100;
    leveledUp = true;
  }

  const updatedPet: PetState = {
    ...pet,
    level: newLevel,
    exp: newExp,
    completedCount: pet.completedCount + 1,
  };
  savePet(updatedPet);

  return { todos: updatedTodos, pet: updatedPet, leveledUp };
}

/**
 * 반복 할 일이 "오늘(또는 이번 주) 아직 안 한 상태"인지 판단.
 * 추천 엔진과 할 일 목록 표시에서 공통으로 사용.
 */
export function isRepeatDue(todo: Todo): boolean {
  if (todo.repeat === "none") return !todo.completed;
  if (!todo.lastCompletedAt) return true;

  const now = new Date();
  const last = new Date(todo.lastCompletedAt);

  if (todo.repeat === "daily") {
    // 마지막 완료가 오늘이 아니면 다시 해야 함
    return (
      now.getFullYear() !== last.getFullYear() ||
      now.getMonth() !== last.getMonth() ||
      now.getDate() !== last.getDate()
    );
  }

  if (todo.repeat === "weekly") {
    // 마지막 완료로부터 7일 지났으면 다시 해야 함
    const diffDays = (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
  }

  return false;
}

/**
 * 추천 대상이 되는 "지금 살아있는 할 일" 목록.
 * - 일반 할 일: 미완료된 것
 * - 반복 할 일: 오늘/이번주 아직 안 한 것
 */
export function getActiveTodos(): Todo[] {
  return getTodos().filter((t) => isRepeatDue(t));
}

/**
 * 마감일을 사람이 읽기 좋은 라벨로 변환.
 * UI의 할 일 목록에서 "D-2", "오늘 마감" 등으로 표시.
 */
export function daysLabel(
  deadline: string | null,
): { text: string; urgent: boolean } | null {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dl = new Date(deadline);
  dl.setHours(0, 0, 0, 0);
  const diff = Math.round(
    (dl.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diff < 0) return { text: `${Math.abs(diff)}일 지남`, urgent: true };
  if (diff === 0) return { text: "오늘 마감", urgent: true };
  if (diff === 1) return { text: "내일 마감", urgent: true };
  if (diff <= 3) return { text: `D-${diff}`, urgent: true };
  return { text: `D-${diff}`, urgent: false };
}
