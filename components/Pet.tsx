"use client";

type PetProps = {
  size?: number;
  mood?: "happy" | "thinking" | "sleepy";
  level?: number;
};

/**
 * 그만미루의 마스코트 펫 — 커스텀 SVG로 그린 둥근 강아지/곰 하이브리드.
 * 외부 IP 침해 없이 자체 캐릭터.
 */
export default function Pet({ size = 160, mood = "happy", level = 1 }: PetProps) {
  // 레벨별 색상 변화 (성장 시각화)
  const bodyColors = ["#FFD9A0", "#FFC078", "#F0A856", "#D88B3A", "#B36A1F"];
  const bodyColor = bodyColors[Math.min(level - 1, bodyColors.length - 1)];

  return (
    <div
      className="pet-shadow animate-float inline-block"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 200 200"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
      >
        {/* 그림자 */}
        <ellipse cx="100" cy="185" rx="55" ry="6" fill="#3D2B1F" opacity="0.12" />

        {/* 몸통 */}
        <ellipse cx="100" cy="135" rx="58" ry="48" fill={bodyColor} />

        {/* 배 */}
        <ellipse cx="100" cy="150" rx="38" ry="28" fill="#FFF1D6" />

        {/* 머리 */}
        <circle cx="100" cy="85" r="52" fill={bodyColor} />

        {/* 귀 왼쪽 */}
        <ellipse
          cx="62"
          cy="55"
          rx="14"
          ry="22"
          fill={bodyColor}
          transform="rotate(-25 62 55)"
        />
        <ellipse
          cx="62"
          cy="58"
          rx="7"
          ry="13"
          fill="#FFB89A"
          transform="rotate(-25 62 58)"
        />

        {/* 귀 오른쪽 */}
        <ellipse
          cx="138"
          cy="55"
          rx="14"
          ry="22"
          fill={bodyColor}
          transform="rotate(25 138 55)"
        />
        <ellipse
          cx="138"
          cy="58"
          rx="7"
          ry="13"
          fill="#FFB89A"
          transform="rotate(25 138 58)"
        />

        {/* 볼터치 */}
        <circle cx="65" cy="98" r="9" fill="#FFB4A8" opacity="0.7" />
        <circle cx="135" cy="98" r="9" fill="#FFB4A8" opacity="0.7" />

        {/* 눈 - mood에 따라 다르게 */}
        {mood === "happy" && (
          <>
            <path
              d="M 78 82 Q 82 76 86 82"
              stroke="#3D2B1F"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 114 82 Q 118 76 122 82"
              stroke="#3D2B1F"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        {mood === "thinking" && (
          <>
            <circle cx="82" cy="82" r="3.5" fill="#3D2B1F" />
            <circle cx="118" cy="82" r="3.5" fill="#3D2B1F" />
          </>
        )}
        {mood === "sleepy" && (
          <>
            <path
              d="M 76 82 L 88 82"
              stroke="#3D2B1F"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M 112 82 L 124 82"
              stroke="#3D2B1F"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        )}

        {/* 코 */}
        <ellipse cx="100" cy="95" rx="4" ry="3" fill="#3D2B1F" />

        {/* 입 */}
        <path
          d="M 100 98 L 100 102 M 100 102 Q 95 107 90 104 M 100 102 Q 105 107 110 104"
          stroke="#3D2B1F"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* 손 (작은 발) */}
        <ellipse cx="55" cy="155" rx="10" ry="8" fill={bodyColor} />
        <ellipse cx="145" cy="155" rx="10" ry="8" fill={bodyColor} />

        {/* 레벨 표시 (별) */}
        {level > 1 && (
          <g transform="translate(155, 25)">
            <circle cx="0" cy="0" r="14" fill="#FFD45A" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fontSize="14"
              fontWeight="bold"
              fill="#3D2B1F"
            >
              {level}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
