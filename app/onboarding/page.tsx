"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { savePet } from "@/lib/storage";
import Pet from "@/components/Pet";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [petName, setPetName] = useState("");

  const handleFinish = () => {
    const name = petName.trim() || "미루";
    savePet({
      name,
      level: 1,
      exp: 0,
      completedCount: 0,
    });
    router.push("/chat");
  };

  return (
    <main className="flex min-h-screen flex-col bg-cream">
      {/* 상단 진행도 */}
      <div className="flex gap-2 px-6 pt-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              n <= step ? "bg-coral" : "bg-mist"
            }`}
          />
        ))}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {step === 1 && (
          <div className="text-center max-w-sm animate-pop">
            <Pet size={180} mood="happy" />
            <h2 className="font-display text-3xl mt-6 text-cocoa">
              안녕! 처음 만나네 👋
            </h2>
            <p className="text-cocoa/70 mt-3 leading-relaxed font-body">
              난 너의 새로운 친구가 될 펫이야.<br />
              앞으로 같이 할 일을 정리해볼래?
            </p>
            <button
              onClick={() => setStep(2)}
              className="mt-10 w-full bg-coral text-white py-4 rounded-2xl font-semibold text-base hover:bg-coral/90 active:scale-95 transition-all shadow-lg shadow-coral/30"
            >
              좋아, 시작할래
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="text-center max-w-sm animate-pop">
            <Pet size={180} mood="thinking" />
            <h2 className="font-display text-3xl mt-6 text-cocoa">
              내 이름을 지어줘
            </h2>
            <p className="text-cocoa/70 mt-3 font-body">
              부르고 싶은 이름이면 뭐든 좋아!
            </p>
            <input
              type="text"
              value={petName}
              onChange={(e) => setPetName(e.target.value)}
              placeholder="예: 미루, 두부, 호빵..."
              maxLength={10}
              autoFocus
              className="mt-8 w-full px-5 py-4 rounded-2xl bg-white border-2 border-mist focus:border-coral focus:outline-none text-center text-lg font-display"
            />
            <button
              onClick={() => setStep(3)}
              disabled={!petName.trim()}
              className="mt-6 w-full bg-coral text-white py-4 rounded-2xl font-semibold text-base hover:bg-coral/90 active:scale-95 transition-all shadow-lg shadow-coral/30 disabled:bg-cocoa/20 disabled:shadow-none"
            >
              이 이름이 마음에 들어
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="text-center max-w-sm animate-pop">
            <Pet size={180} mood="happy" />
            <h2 className="font-display text-3xl mt-6 text-cocoa">
              반가워, 난 <span className="text-coral">{petName}</span>야!
            </h2>
            <div className="mt-6 bg-butter rounded-2xl p-5 text-left font-body">
              <p className="text-cocoa/80 leading-relaxed text-sm">
                💬 나한테 채팅하듯 말 걸면 돼.<br />
                <span className="font-semibold">"나 지금 2시간 있고 좀 피곤해"</span>처럼<br />
                상태 한 줄만 말해줘.
              </p>
              <p className="text-cocoa/80 leading-relaxed text-sm mt-3">
                🌱 그럼 내가 너한테 딱 맞는 할 일을<br />
                딱 하나만 골라줄게.
              </p>
            </div>
            <button
              onClick={handleFinish}
              className="mt-8 w-full bg-coral text-white py-4 rounded-2xl font-semibold text-base hover:bg-coral/90 active:scale-95 transition-all shadow-lg shadow-coral/30"
            >
              {petName}와 시작하기
            </button>
          </div>
        )}
      </div>

      {/* 푸터 */}
      <div className="text-center pb-6 text-xs text-cocoa/40 font-body">
        그만미루 · 멋쟁이사자처럼 대학 14기
      </div>
    </main>
  );
}
