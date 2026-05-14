# 🐶 그만미루 — Demo

> 멋쟁이사자처럼 대학 14기 공모전 가산점용 데모

채팅 한 줄에 AI 펫이 딱 하나의 할 일을 추천해주는 투두 코치 앱.

## 🚀 5분 안에 실행하기

### 1. Gemini API 키 발급 (5분)

1. https://aistudio.google.com/app/apikey 접속
2. 구글 계정 로그인
3. **"Create API key"** 클릭 → 키 복사
4. **카드 등록 불필요, 완전 무료**

### 2. 프로젝트 설치

```bash
# 의존성 설치
npm install

# 환경변수 파일 만들기
cp .env.local.example .env.local
```

`.env.local` 파일을 열어서 위에서 받은 API 키 붙여넣기:

```
GEMINI_API_KEY=AIzaSy...
```

### 3. 로컬 실행

```bash
npm run dev
```

브라우저에서 http://localhost:3000 열기.

## 🌐 Vercel 배포 (5분, 무료)

### 방법 A: GitHub 연동 (추천)

1. 이 폴더를 GitHub 레포로 푸시
2. https://vercel.com 가입 (GitHub 계정으로)
3. **"Add New Project"** → 레포 선택
4. **Environment Variables** 섹션에서:
   - Key: `GEMINI_API_KEY`
   - Value: 본인 API 키
5. **Deploy** 클릭
6. 약 1분 후 배포 완료 → `https://your-app.vercel.app` 링크 받음

### 방법 B: Vercel CLI

```bash
npm i -g vercel
vercel
# 안내에 따라 진행, 환경변수 GEMINI_API_KEY 등록
```

## 📸 IR DECK 슬라이드 5용 스크린샷 3컷

데모 작동 후 다음 3컷을 모바일 크기로 캡처해서 슬라이드에 박으세요:

| # | 화면 | URL | 캡처 포인트 |
|---|---|---|---|
| 1 | 온보딩 (펫 이름 짓기) | `/onboarding` | Step 2 화면 — "내 이름을 지어줘" |
| 2 | 채팅 + 추천 카드 | `/chat` | 사용자 메시지 + 펫 응답 + 추천 카드 (후회 확률 % 보이게) |
| 3 | 펫 성장 (레벨업 직후) | `/pet?leveled=1` | 레벨업 축하 모달 |

**캡처 팁**:
- Chrome 개발자도구(F12) → 디바이스 모드(Ctrl+Shift+M) → "iPhone 14 Pro" 선택 → 캡처
- 폭 약 390px로 캡처하면 슬라이드에 박을 때 깔끔함

## 🎨 디자인 톤

- **컬러**: 크림(#FFF8EC) 베이스 + 코랄(#FF7A6B) 포인트 + 버터(#FFE9B0) 보조
- **폰트**: 본문 Pretendard, 디스플레이 Gowun Dodum
- **분위기**: 따뜻하고 다정한, "꾸민 듯 안 꾸민 듯"

## 📁 파일 구조

```
geumanmiru/
├── app/
│   ├── page.tsx               # 랜딩 (자동 라우팅)
│   ├── onboarding/page.tsx    # 온보딩 (펫 이름 짓기)
│   ├── chat/page.tsx          # 채팅 메인 화면 ★ 핵심
│   ├── pet/page.tsx           # 펫 성장/스탯 화면
│   ├── api/chat/route.ts      # Gemini API 라우트 ★ 핵심
│   ├── layout.tsx
│   └── globals.css
├── components/
│   └── Pet.tsx                # 자체 펫 캐릭터 SVG
├── lib/
│   └── storage.ts             # localStorage 헬퍼 (펫·할일 상태)
└── package.json
```

## 🛠️ 핵심 기능 (가산점 충족)

- ✅ AI 펫에게 채팅으로 상태 한 줄 입력 → 할 일 추천
- ✅ "후회 확률 %" UI로 미루기 리스크 시각화
- ✅ 펫 성장 시스템 (할 일 완료 → 경험치 → 레벨업)
- ✅ 30초 온보딩 (펫 이름 짓기만)
- ✅ 할 일 CRUD (추가/완료)

## 🐛 트러블슈팅

**Q. `GEMINI_API_KEY가 설정되지 않았어요` 에러가 떠요**
- `.env.local` 파일이 프로젝트 루트에 있는지 확인
- 파일 수정 후 `npm run dev` 재실행
- Vercel 배포 시: Vercel 대시보드 → Settings → Environment Variables에 등록했는지 확인

**Q. 추천이 너무 단순해요**
- `app/api/chat/route.ts`의 `SYSTEM_PROMPT` 수정해서 톤·로직 조정 가능
- `gemini-1.5-flash` → `gemini-1.5-pro`로 바꾸면 품질 올라감 (단 응답 속도 느려짐)

**Q. 새 펫으로 다시 시작하려면?**
- 브라우저 개발자도구 → Application → Local Storage → 도메인 선택 → 모두 삭제

## 📝 라이선스

이 프로젝트는 멋쟁이사자처럼 대학 14기 공모전 출품작입니다.
펫 캐릭터 SVG는 100% 자체 제작 — IP 침해 없음.
