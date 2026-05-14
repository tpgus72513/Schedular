"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getPet } from "@/lib/storage";
import Pet from "@/components/Pet";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // 펫 이미 만들어져 있으면 바로 채팅, 아니면 온보딩
    const pet = getPet();
    const timer = setTimeout(() => {
      router.replace(pet ? "/chat" : "/onboarding");
    }, 1800);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-cream px-6">
      <div className="text-center animate-pop">
        <Pet size={200} mood="happy" level={1} />
        <h1 className="font-display text-5xl mt-6 text-cocoa tracking-tight">
          그만미루
        </h1>
        <p className="text-sm mt-3 text-cocoa/60 font-body">
          지금 뭐부터 해야 할지 말해주는 AI 펫 투두 코치
        </p>
        <div className="mt-8 flex justify-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-coral animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 rounded-full bg-coral animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 rounded-full bg-coral animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </main>
  );
}
