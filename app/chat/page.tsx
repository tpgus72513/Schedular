"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getOrCreatePet,
  getTodos,
  getActiveTodos,
  addTodo,
  completeTodoAndGrow,
  isRepeatDue,
  daysLabel,
  type PetState,
  type Todo,
  type Importance,
  type FocusLevel,
  type RepeatType,
} from "@/lib/storage";
import { recommend } from "@/lib/recommend";
import Pet from "@/components/Pet";

type Message = {
  id: string;
  role: "user" | "pet";
  text: string;
  recommendation?: {
    todo: string;
    reason: string;
    regretProbability: number;
    isNewSuggestion: boolean;
  };
};

const IMPORTANCE_LABELS: Record<Importance, string> = {
  1: "낮음",
  2: "보통",
  3: "높음",
};
const FOCUS_LABELS: Record<FocusLevel, string> = {
  1: "가볍게",
  2: "보통",
  3: "깊게",
};
const REPEAT_LABELS: Record<RepeatType, string> = {
  none: "반복 안 함",
  daily: "매일",
  weekly: "매주",
};

export default function ChatPage() {
  const router = useRouter();
  const [pet, setPet] = useState<PetState | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTodos, setShowTodos] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 할 일 추가 폼 상태
  const [newText, setNewText] = useState("");
  const [newImportance, setNewImportance] = useState<Importance>(2);
  const [newFocus, setNewFocus] = useState<FocusLevel>(2);
  const [newRepeat, setNewRepeat] = useState<RepeatType>("none");
  const [newDeadline, setNewDeadline] = useState("");

  useEffect(() => {
    const p = getOrCreatePet();
    if (!getTodos && !p) {
      router.replace("/onboarding");
      return;
    }
    const existingPet = getOrCreatePet();
    setPet(existingPet);
    setTodos(getTodos());
    setMessages([
      {
        id: "welcome",
        role: "pet",
        text: `안녕! 오늘 컨디션 어때? "지금 1시간 있고 피곤해" 처럼 말해줘 ☺️`,
      },
    ]);
  }, [router]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const refreshTodos = () => setTodos(getTodos());

  const handleSend = async () => {
    if (!input.trim() || loading || !pet) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text: input.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    const messageText = input.trim();
    setInput("");
    setLoading(true);

    // ── 1. 규칙 엔진이 추천을 결정 (API 없이 100% 작동) ──
    const activeTodos = getActiveTodos();
    const rec = recommend(messageText, activeTodos);

    // ── 2. AI에게 "말투만" 다듬어달라고 요청 (실패해도 무관) ──
    let petMessage = rec.petMessageFallback;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: messageText,
          petName: pet.name,
          petMessageFallback: rec.petMessageFallback,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.petMessage) petMessage = data.petMessage;
      }
    } catch {
      // 네트워크 실패해도 규칙 엔진 폴백 메시지 사용 → 에러 안 보임
    }

    const petMsg: Message = {
      id: crypto.randomUUID(),
      role: "pet",
      text: petMessage,
      recommendation: {
        todo: rec.recommendedTodo,
        reason: rec.reason,
        regretProbability: rec.regretProbability,
        isNewSuggestion: rec.isNewSuggestion,
      },
    };
    setMessages((prev) => [...prev, petMsg]);
    setLoading(false);
  };

  const handleAcceptRecommendation = (
    rec: NonNullable<Message["recommendation"]>,
  ) => {
    if (rec.isNewSuggestion) {
      const updated = addTodo({ text: rec.todo, importance: 2, focusLevel: 2 });
      setTodos(updated);
    }
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "pet",
        text: "좋아! 같이 해보자 🌟 끝나면 할 일 목록에서 완료 눌러줘!",
      },
    ]);
    setShowTodos(true);
  };

  const handleAddTodo = () => {
    if (!newText.trim()) return;
    const updated = addTodo({
      text: newText.trim(),
      importance: newImportance,
      focusLevel: newFocus,
      repeat: newRepeat,
      deadline: newDeadline || null,
    });
    setTodos(updated);
    // 폼 초기화
    setNewText("");
    setNewImportance(2);
    setNewFocus(2);
    setNewRepeat("none");
    setNewDeadline("");
  };

  const handleCompleteTodo = (todoId: string) => {
    if (!pet) return;
    const { pet: newPet, leveledUp } = completeTodoAndGrow(todoId);
    refreshTodos();
    setPet(newPet);

    if (leveledUp) {
      router.push("/pet?leveled=1");
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "pet",
          text: "해냈다! 정말 멋져 🎉 (+25 경험치)",
        },
      ]);
    }
  };

  if (!pet) return null;

  const activeTodos = todos.filter((t) => isRepeatDue(t));
  const doneTodos = todos.filter((t) => t.repeat === "none" && t.completed);

  return (
    <main className="flex min-h-screen flex-col bg-cream max-w-md mx-auto">
      {/* 헤더 */}
      <header className="bg-butter px-5 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm">
        <Link href="/pet" className="flex items-center gap-3 flex-1">
          <div className="animate-wiggle">
            <Pet size={56} mood="happy" level={pet.level} />
          </div>
          <div>
            <div className="font-display text-xl text-cocoa">{pet.name}</div>
            <div className="text-xs text-cocoa/60 font-body">
              Lv.{pet.level} · 함께한 일 {pet.completedCount}개
            </div>
          </div>
        </Link>
        <button
          onClick={() => setShowTodos(!showTodos)}
          className="bg-white rounded-full px-3.5 py-1.5 text-xs font-body font-semibold text-cocoa shadow-sm hover:bg-cream transition"
        >
          📋 할 일 {activeTodos.length}
        </button>
      </header>

      {/* 할 일 패널 */}
      {showTodos && (
        <div className="bg-mist px-5 py-4 border-b border-cocoa/5 animate-pop max-h-[60vh] overflow-y-auto scrollbar-soft">
          {/* 할 일 추가 폼 */}
          <div className="bg-white rounded-xl p-3 mb-3">
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="할 일을 입력하세요"
              className="w-full px-3 py-2 text-sm rounded-lg bg-cream border border-cocoa/10 focus:border-coral focus:outline-none font-body mb-2.5"
            />

            {/* 중요도 */}
            <div className="mb-2">
              <span className="text-[11px] text-cocoa/50 font-body">중요도</span>
              <div className="flex gap-1.5 mt-1">
                {([1, 2, 3] as Importance[]).map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setNewImportance(lv)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-body font-semibold transition ${
                      newImportance === lv
                        ? "bg-coral text-white"
                        : "bg-cream text-cocoa/60"
                    }`}
                  >
                    {IMPORTANCE_LABELS[lv]}
                  </button>
                ))}
              </div>
            </div>

            {/* 집중도 */}
            <div className="mb-2">
              <span className="text-[11px] text-cocoa/50 font-body">
                집중도 (얼마나 깊게 해야 하나)
              </span>
              <div className="flex gap-1.5 mt-1">
                {([1, 2, 3] as FocusLevel[]).map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setNewFocus(lv)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-body font-semibold transition ${
                      newFocus === lv
                        ? "bg-sage text-white"
                        : "bg-cream text-cocoa/60"
                    }`}
                  >
                    {FOCUS_LABELS[lv]}
                  </button>
                ))}
              </div>
            </div>

            {/* 반복 */}
            <div className="mb-2">
              <span className="text-[11px] text-cocoa/50 font-body">반복</span>
              <div className="flex gap-1.5 mt-1">
                {(["none", "daily", "weekly"] as RepeatType[]).map((rp) => (
                  <button
                    key={rp}
                    onClick={() => setNewRepeat(rp)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-body font-semibold transition ${
                      newRepeat === rp
                        ? "bg-peach text-white"
                        : "bg-cream text-cocoa/60"
                    }`}
                  >
                    {REPEAT_LABELS[rp]}
                  </button>
                ))}
              </div>
            </div>

            {/* 마감일 */}
            <div className="mb-3">
              <span className="text-[11px] text-cocoa/50 font-body">
                마감일 (선택)
              </span>
              <input
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg bg-cream border border-cocoa/10 focus:border-coral focus:outline-none font-body mt-1"
              />
            </div>

            <button
              onClick={handleAddTodo}
              disabled={!newText.trim()}
              className="w-full py-2 bg-coral text-white text-sm rounded-lg font-semibold hover:bg-coral/90 active:scale-95 transition disabled:bg-cocoa/20"
            >
              할 일 추가
            </button>
          </div>

          {/* 활성 할 일 목록 */}
          {activeTodos.length > 0 && (
            <div className="space-y-1.5">
              {activeTodos.map((todo) => {
                const dLabel = daysLabel(todo.deadline);
                return (
                  <div
                    key={todo.id}
                    className="flex items-start gap-2 bg-white rounded-lg px-3 py-2.5"
                  >
                    <button
                      onClick={() => handleCompleteTodo(todo.id)}
                      className="w-5 h-5 rounded-full border-2 border-coral hover:bg-coral/20 transition flex-shrink-0 mt-0.5"
                      aria-label="완료"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-body text-cocoa">
                        {todo.text}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-[10px] bg-coral/10 text-coral px-1.5 py-0.5 rounded font-body">
                          중요도 {IMPORTANCE_LABELS[todo.importance]}
                        </span>
                        <span className="text-[10px] bg-sage/15 text-sage px-1.5 py-0.5 rounded font-body">
                          {FOCUS_LABELS[todo.focusLevel]}
                        </span>
                        {todo.repeat !== "none" && (
                          <span className="text-[10px] bg-peach/20 text-peach px-1.5 py-0.5 rounded font-body">
                            🔁 {REPEAT_LABELS[todo.repeat]}
                          </span>
                        )}
                        {dLabel && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-body ${
                              dLabel.urgent
                                ? "bg-red-100 text-red-500"
                                : "bg-cocoa/5 text-cocoa/50"
                            }`}
                          >
                            ⏰ {dLabel.text}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {doneTodos.length > 0 && (
            <details className="mt-3">
              <summary className="text-xs text-cocoa/50 font-body cursor-pointer">
                완료한 일 {doneTodos.length}개
              </summary>
              <div className="space-y-1 mt-2">
                {doneTodos.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="text-xs text-cocoa/50 font-body line-through pl-7"
                  >
                    {t.text}
                  </div>
                ))}
              </div>
            </details>
          )}

          {activeTodos.length === 0 && doneTodos.length === 0 && (
            <p className="text-xs text-cocoa/50 text-center py-2 font-body">
              위에서 할 일을 추가하면 내가 똑똑하게 골라줄게!
            </p>
          )}
        </div>
      )}

      {/* 메시지 영역 */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto scrollbar-soft px-4 py-5 space-y-4"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            } animate-pop`}
          >
            {msg.role === "pet" && (
              <div className="mr-2 flex-shrink-0">
                <Pet size={40} mood="happy" />
              </div>
            )}

            <div
              className={`max-w-[78%] ${
                msg.role === "user" ? "items-end" : "items-start"
              } flex flex-col`}
            >
              <div
                className={`relative px-4 py-2.5 ${
                  msg.role === "user"
                    ? "bg-coral text-white rounded-2xl rounded-tr-sm bubble-user"
                    : "bg-butter text-cocoa rounded-2xl rounded-tl-sm bubble-pet"
                }`}
              >
                <p className="text-sm font-body leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </p>
              </div>

              {/* 추천 카드 */}
              {msg.recommendation && (
                <div className="mt-2 bg-white rounded-2xl p-4 shadow-sm border border-mist max-w-full">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-coral font-body">
                      💡 추천
                    </span>
                    {msg.recommendation.isNewSuggestion && (
                      <span className="text-[10px] bg-sage/20 text-sage px-2 py-0.5 rounded-full font-body font-semibold">
                        새로 제안
                      </span>
                    )}
                  </div>
                  <p className="font-display text-base text-cocoa leading-snug mb-2">
                    {msg.recommendation.todo}
                  </p>
                  <p className="text-xs text-cocoa/60 font-body leading-relaxed mb-3">
                    {msg.recommendation.reason}
                  </p>
                  <div className="bg-mist rounded-lg px-3 py-2 mb-3">
                    <div className="flex justify-between items-center text-xs font-body mb-1">
                      <span className="text-cocoa/70">미뤘을 때 후회 확률</span>
                      <span className="font-bold text-coral">
                        {msg.recommendation.regretProbability}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-white rounded-full overflow-hidden">
                      <div
                        className="h-full bg-coral transition-all duration-500"
                        style={{
                          width: `${msg.recommendation.regretProbability}%`,
                        }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      handleAcceptRecommendation(msg.recommendation!)
                    }
                    className="w-full bg-coral text-white py-2.5 rounded-xl text-sm font-semibold font-body hover:bg-coral/90 active:scale-95 transition"
                  >
                    좋아, 이거 할게
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="mr-2 flex-shrink-0">
              <Pet size={40} mood="thinking" />
            </div>
            <div className="bg-butter px-4 py-3 rounded-2xl rounded-tl-sm relative bubble-pet">
              <div className="flex gap-1">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="w-2 h-2 rounded-full bg-cocoa/30 animate-bounce"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 빠른 예시 */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex gap-2 flex-wrap">
          {[
            "나 지금 2시간 있고 좀 피곤해",
            "30분만 있어, 가볍게 뭐 할까?",
            "스트레스 받아, 단순한 거 추천해줘",
          ].map((ex) => (
            <button
              key={ex}
              onClick={() => setInput(ex)}
              className="text-xs bg-white text-cocoa/70 px-3 py-1.5 rounded-full border border-mist hover:border-coral hover:text-coral transition font-body"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {/* 입력창 */}
      <div className="p-4 bg-cream border-t border-mist">
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`${pet.name}에게 말 걸어보기...`}
            rows={1}
            className="flex-1 px-4 py-3 rounded-2xl bg-white border-2 border-mist focus:border-coral focus:outline-none text-sm font-body resize-none"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="bg-coral text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg hover:bg-coral/90 active:scale-95 transition disabled:bg-cocoa/20 flex-shrink-0"
            aria-label="보내기"
          >
            ↑
          </button>
        </div>
      </div>
    </main>
  );
}
