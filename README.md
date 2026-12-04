# KAU Notice Hub

KAU Notice Hub 백엔드 API를 화면에서 탐색하고, 공지 기반 챗봇에 질문할 수 있는 Next.js 프론트엔드입니다.

프론트는 공지 JSON 파일을 직접 읽지 않습니다. 브라우저는 프론트 `/api/*`를 호출하고, Next.js Route Handler가 FastAPI 백엔드로 요청을 전달합니다.

## 기능

- 공지 대상(학부재학생, 신입생·편입생 등), 대상자(게시판), 중분류, 세부 홈페이지 필터 기반 공지 탐색
- 검색어와 필터 상태의 URL 동기화
- 공지 상세, 원문 링크, 첨부파일 표시, Markdown 본문 렌더링
- 공지 챗봇 (SSE 스트리밍 응답). 입력란 위 드롭다운에서 고른 공지 대상을 `userGroup`으로 보내 그 대상 공지에서 찾음. 목록의 게시판 필터는 챗봇에 넘기지 않음
- 데스크톱은 사이드바 챗봇, 모바일은 우하단 버튼으로 여는 전체화면 챗봇 시트
- SEO 메타데이터, Open Graph 이미지, `sitemap.xml`, `robots.txt`
- 카카오 로그인, 공지 북마크(목록·상세의 북마크 버튼, `/bookmarks` 내 북마크), 회원 탈퇴

## 기술 스택

- Next.js 14 App Router
- TypeScript
- Tailwind CSS (`@tailwindcss/typography`)
- react-markdown + remark-gfm / remark-breaks (공지 본문 렌더링)
- FastAPI 백엔드 API 프록시

## 빠른 시작

요구사항:

- Node.js 18.17+ (운영 Vercel은 20.x)
- yarn
- 상위 `BackEnd` FastAPI 서버

설치:

```bash
yarn install
```

환경변수:

```bash
cp .env.example .env.local
```

로컬 기본값:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GITHUB_URL=https://github.com/KAU-HUB-Official
NEXT_PUBLIC_CONTACT_EMAIL=qktjwl123@gmail.com
```

선택 환경변수(서버 전용, 설명은 `.env.example`과 `docs/DEPLOYMENT.md`):

- `NOTICE_API_BASE_URL`: 서버에서만 다른 백엔드 주소를 쓸 때
- `NOTICE_API_INTERNAL_TOKEN`: 백엔드 `INTERNAL_PROXY_TOKEN`과 같은 값. 설정하면 실제 브라우저 IP를 백엔드에 넘겨 IP별 요청 제한이 동작한다
- `KAKAO_REST_API_KEY`, `KAKAO_REDIRECT_URI`: 카카오 로그인

백엔드 실행:

```bash
cd ../BackEnd
python3 -m pip install -e '.[dev]'
uvicorn app.main:app --reload --port 8000
```

프론트 실행:

```bash
yarn dev
```

확인 URL:

- 프론트: `http://localhost:3000`
- 프론트 API 프록시: `http://localhost:3000/api/notices`
- 백엔드 API 문서: `http://localhost:8000/docs`

## 스크립트

- `yarn dev`: 개발 서버
- `yarn build`: 프로덕션 빌드
- `yarn start`: 프로덕션 실행
- `yarn lint`: ESLint
- `yarn typecheck`: TypeScript 타입 검사

## 공개 링크 설정

푸터의 GitHub와 문의 이메일은 아래 환경변수로 교체할 수 있습니다. 미설정 시 코드의 기본값(`https://github.com/KAU-HUB-Official`, `qktjwl123@gmail.com`)을 사용합니다.

- `NEXT_PUBLIC_GITHUB_URL`
- `NEXT_PUBLIC_CONTACT_EMAIL`

`NEXT_PUBLIC_CONTACT_EMAIL`은 푸터뿐 아니라 `/about`, `/privacy`의 문의처에도 함께 노출됩니다.

## SEO 설정

`NEXT_PUBLIC_SITE_URL`은 canonical URL, Open Graph, `sitemap.xml`, `robots.txt`의 기준 origin입니다. 미설정 시 운영 도메인 `https://kau-notice-hub.app`을 사용합니다. 운영 환경에서 이 값을 다른 도메인으로 설정하면 canonical과 sitemap이 그 도메인을 가리키므로, Vercel 기본 별칭(`*.vercel.app`)으로 덮어쓰지 않도록 주의하세요.

## 안내 페이지

공통 푸터에서 모든 페이지에서 접근할 수 있습니다.

- `/about`: 서비스 소개, 데이터 출처, 비공식 서비스 고지
- `/privacy`: 개인정보처리방침, 수집 항목(카카오 회원번호 포함)과 처리 위탁 안내

로그인 이용자 페이지:

- `/bookmarks`: 내 북마크 목록, 목록에서 내려간 공지는 저장된 제목·원문 링크로 표시, 회원 탈퇴
- `/auth/kakao/login?next=/경로`: 카카오 로그인 시작
- `/auth/kakao/callback`: 카카오 Redirect URI. state 확인 뒤 로그인 쿠키를 저장하고 `next`로 돌아감

## API 프록시

프론트가 제공하는 route handler:

```text
GET  /api/notices
GET  /api/notices/[id]
POST /api/chat          # 단발 JSON 응답
POST /api/chat/stream   # SSE(text/event-stream) 스트리밍 응답, 챗봇 UI 기본 경로

# 로그인 필요. 토큰은 httpOnly 쿠키에서 BFF가 꺼내 Authorization: Bearer로 붙인다
GET    /api/me
DELETE /api/me                     # 회원 탈퇴 (북마크도 삭제, 쿠키 삭제)
POST   /api/auth/logout            # 쿠키만 삭제
GET    /api/bookmarks?page&pageSize
GET    /api/bookmarks/ids          # 북마크 아이콘 표시용. 401이면 로그아웃 상태
PUT    /api/bookmarks/[noticeId]
DELETE /api/bookmarks/[noticeId]
```

목록 query parameter:

- `q`: 검색어
- `target`: 공지 대상 필터(공지 적용 대상 라벨 기준). `학부재학생`, `신입생·편입생`, `일반대학원생`, `특수대학원생`, `교직원·기타`
- `audience`: 대상자(게시판) 필터
- `group`: 중분류 필터
- `source`: 세부 홈페이지 필터
- `page`: 페이지 번호
- `pageSize`: 페이지 크기

`source` 필터는 `학부 재학생(학과/전공별)`, `대학원생`, `평생·전문교육원` 범위에서만 사용합니다.

## 프로젝트 구조

```text
src/app                 Next.js 페이지, API route handler, SEO(sitemap/robots/OG)
src/app/about           서비스 소개
src/app/privacy         개인정보처리방침
src/app/bookmarks       내 북마크
src/app/auth/kakao      카카오 로그인 시작·콜백
src/components          공지 탐색, 목록, 상세 표시, Markdown 본문, 챗봇 UI
src/lib/types.ts        프론트 타입
src/lib/notices.ts      필터 sentinel, source 표시 유틸, 링크 스킴 검증
src/lib/notice-markdown.ts 공지 본문 Markdown 보정 (굵게 표시, 가린 번호의 별표, 줄바꿈 낀 링크)
src/lib/site.ts         사이트 메타데이터, 메타 설명 생성 유틸
src/server/notices      백엔드 API 클라이언트
src/server/auth         로그인 쿠키, 카카오 Redirect URI, 로그인 필요 route 공통 처리
src/lib/bookmark-store.ts 로그인 상태와 북마크 ID 공유 (useSyncExternalStore)
src/lib/target-store.ts 공지 목록과 챗봇이 함께 쓰는 '공지 대상' 선택 (localStorage 기억)
docs                    운영에 필요한 보조 문서
```

## 문서

- [배포](docs/DEPLOYMENT.md)
- [분류와 필터](docs/CLASSIFICATION.md)
- [데이터 계약](docs/DATA_FORMAT.md)
- [검색](docs/SEARCH.md)
- [챗봇](docs/CHATBOT.md)
