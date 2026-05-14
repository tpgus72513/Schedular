"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { getPet, type PetState } from "@/lib/storage";
import Pet from "@/components/Pet";

function PetPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justLeveled = searchParams.get("leveled") === "1";

  const [pet, setPet] = useState<PetState | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    const p = getPet();
    if (!p) {
      router.replace("/onboarding");
      return;
    }
    setPet(p);

    if (justLeveled) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [router, justLeveled]);

  if (!pet) return null;

  const levelMessages = [
    "새내기 펫",
    "조금 자란 펫",
    "씩씩한 펫",
    "든든한 동료",
    "전설의 펫",
  ];
  const levelMessage =
    levelMessages[Math.min(pet.level - 1, levelMessages.length - 1)];

  return (
    <main className="flex min-h-screen flex-col bg-cream max-w-md mx-auto relative overflow-hidden">
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cocoa/40 backdrop-blur-sm animate-pop">
          <div className="bg-cream rounded-3xl p-8 max-w-xs mx-6 text-center shadow-2xl">
            <div className="text-5xl mb-3">🎉</div>
            <h2 className="font-display text-2xl text-coral mb-2">레벨 업!</h2>
            <Pet size={140} mood="happy" level={pet.level} />
            <p className="font-body text-cocoa mt-4 leading-relaxed">
              <span className="font-bold text-coral">{pet.name}</span>이(가){" "}
              <br />
              <span className="font-bold">Lv.{pet.level}</span>이 되었어요!
            </p>
            <button
              onClick={() => setShowCelebration(false)}
              className="mt-6 w-full bg-coral text-white py-3 rounded-2xl font-semibold hover:bg-coral/90 active:scale-95 transition"
            >
              계속 함께하기
            </button>
          </div>
        </div>
      )}

      <header className="px-5 pt-5 pb-3 flex items-center justify-between">
        <Link
          href="/chat"
          className="text-cocoa/60 text-sm font-body hover:text-cocoa transition"
        >
          ← 채팅으로
        </Link>
        <h1 className="font-display text-base text-cocoa">내 펫</h1>
        <div className="w-16" />
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="text-center">
          <div className="animate-float">
            <Pet size={220} mood="happy" level={pet.level} />
          </div>
          <h2 className="font-display text-4xl mt-6 text-cocoa">{pet.name}</h2>
          <p className="text-coral font-body font-semibold mt-1">
            Lv.{pet.level} · {levelMessage}
          </p>
        </div>

        <div className="w-full max-w-sm mt-8">
          <div className="flex justify-between text-xs font-body text-cocoa/60 mb-1.5">
            <span>다음 레벨까지</span>
            <span className="font-bold text-coral">{pet.exp} / 100 EXP</span>
          </div>
          <div className="h-3 bg-mist rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-peach to-coral transition-all duration-700"
              style={{ width: `${pet.exp}%` }}
            />
          </div>
        </div>

        <div className="w-full max-w-sm mt-8 grid grid-cols-2 gap-3">
          <div className="bg-butter rounded-2xl p-4 text-center">
            <div className="text-3xl font-display text-cocoa">
              {pet.completedCount}
            </div>
            <div className="text-xs text-cocoa/60 font-body mt-1">
              함께 해낸 일
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 text-center border border-mist">
            <div className="text-3xl font-display text-coral">{pet.level}</div>
            <div className="text-xs text-cocoa/60 font-body mt-1">
              현재 레벨
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 mt-6 max-w-sm w-full border border-mist">
          <p className="text-sm font-body text-cocoa/80 leading-relaxed text-center">
            {pet.completedCount === 0 ? (
              <>
                아직 함께 한 일이 없어!
                <br />
                채팅에서 첫 할 일을 시작해볼까?
              </>
            ) : pet.level < 3 ? (
              <>
                나랑 함께해줘서 고마워 🌱
                <br />
                하나씩 해나가다 보면 우린 더 친해질 거야!
              </>
            ) : (
              <>
                우리 이제 진짜 친구다! ✨
                <br />
                앞으로도 계속 같이 하자!
              </>
            )}
          </p>
        </div>
      </div>

      <div className="p-5">
        <Link
          href="/chat"
          className="block w-full bg-coral text-white py-4 rounded-2xl font-semibold text-center hover:bg-coral/90 active:scale-95 transition shadow-lg shadow-coral/30"
        >
          {pet.name}와 대화 계속하기
        </Link>
      </div>
    </main>
  );
}

export default function PetPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" />}>
      <PetPageInner />
    </Suspense>
  );
}
