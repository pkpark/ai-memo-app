---
name: supabase_memo_migration
overview: LocalStorage 기반 메모 저장소를 Supabase `memos` 테이블로 바꾸고, 기존 Gemini 요약 API는 유지하되 생성된 `summary` 값을 Supabase에 저장하도록 마이그레이션합니다. 로그인 없이 공용 데이터로 동작하는 전제에 맞춰 RLS 정책은 익명 읽기/쓰기 허용으로 구성합니다.
todos:
  - id: db-migration
    content: Supabase MCP로 `memos` 테이블과 공용 RLS 정책 마이그레이션 적용
    status: completed
  - id: supabase-client
    content: Supabase JS 의존성, 환경변수 예시, 클라이언트 유틸 추가
    status: completed
  - id: memo-repository
    content: 메모 CRUD와 camelCase/snake_case 매핑을 담당하는 Supabase 저장소 유틸 작성
    status: completed
  - id: hook-migration
    content: "`useMemos`를 비동기 Supabase CRUD 기반으로 교체하고 요약 저장 유지"
    status: completed
  - id: cleanup-seeding
    content: LocalStorage 자동 시딩 의존성 제거 또는 Supabase에 맞게 정리
    status: completed
  - id: verify
    content: 린트/빌드와 브라우저 수동 흐름 검증
    status: completed
isProject: false
---

# Supabase 메모 마이그레이션 계획

## 전제
- Supabase 프로젝트는 현재 `public` 테이블과 마이그레이션이 비어 있습니다.
- 접근 모델은 로그인 없는 공용 데이터입니다. 즉 모든 사용자가 같은 `memos` 테이블을 읽고 쓸 수 있습니다.
- 요약 생성은 기존 `src/app/api/summarize/route.ts`의 Gemini API를 유지하고, 결과만 `summary` 컬럼에 저장합니다.

## 구현 단계
1. Supabase MCP `apply_migration`으로 `public.memos` 테이블을 생성합니다.
   - 컬럼: `id uuid`, `title text`, `content text`, `category text`, `tags text[]`, `summary text null`, `created_at timestamptz`, `updated_at timestamptz`
   - 정렬용 `updated_at` 또는 `created_at` 인덱스를 추가합니다.
   - RLS를 활성화하고 `anon`, `authenticated`에 `select/insert/update/delete`를 허용하는 정책을 둡니다.

2. 클라이언트 Supabase 연결을 추가합니다.
   - `@supabase/supabase-js` 의존성을 추가합니다.
   - `src/utils/supabase.ts`에서 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 사용해 클라이언트를 생성합니다.
   - `.env.example`에 Supabase 공개 환경변수 예시를 추가합니다.

3. LocalStorage 저장소를 Supabase 저장소로 교체합니다.
   - `src/utils/localStorage.ts` 대신 `src/utils/memoRepository.ts` 같은 비동기 CRUD 유틸을 추가합니다.
   - DB의 `snake_case` 컬럼과 앱의 `camelCase` 타입(`createdAt`, `updatedAt`)을 명시적으로 매핑합니다.
   - 기존 앱 규칙에 맞춰 메모 생성 시 클라이언트에서 `uuidv4()`로 ID를 생성합니다.

4. `src/hooks/useMemos.ts`를 비동기 Supabase 흐름으로 수정합니다.
   - 초기 로드는 `select`로 전체 메모를 가져오고 최신순으로 정렬합니다.
   - `createMemo`, `updateMemo`, `deleteMemo`, `setMemoSummary`, `clearAllMemos`는 Supabase 호출 후 로컬 상태를 갱신합니다.
   - 검색/카테고리 필터, 통계 계산은 현재처럼 클라이언트 상태 기반으로 유지합니다.
   - `setMemoSummary`는 현재 동작과 동일하게 `updatedAt`을 갱신하지 않고 `summary`만 업데이트합니다.

5. 샘플 데이터 시딩 전략을 정리합니다.
   - 현재 `seedSampleData()`는 LocalStorage 전용이므로 초기 자동 시딩 호출은 제거하거나 Supabase용으로 제한합니다.
   - 공용 DB에 매 접속마다 샘플 데이터가 자동 생성되지 않게 합니다.

6. 검증합니다.
   - `npm run lint`와 가능하면 `npm run build`를 실행합니다.
   - 개발 서버에서 메모 생성, 목록 조회, 수정, 삭제, 검색/필터, AI 요약 저장 후 새로고침 유지 여부를 확인합니다.

## 주요 변경 파일
- `src/hooks/useMemos.ts`: LocalStorage 동기 CRUD에서 Supabase 비동기 CRUD로 변경
- `src/utils/localStorage.ts`: 직접 사용 제거 또는 Supabase 저장소로 대체
- `src/utils/supabase.ts`: Supabase client 신규 추가
- `src/types/memo.ts`: 필요 시 DB row/insert/update 타입 보조 정의 추가
- `.env.example`, `package.json`, `package-lock.json`: Supabase 설정/의존성 반영

## 주의점
- 로그인 없는 공용 RLS 정책은 구현이 단순하지만, 배포 환경에서는 누구나 데이터를 읽고 수정할 수 있습니다.
- 기존 브라우저 LocalStorage에 저장된 개인 메모를 자동으로 Supabase로 업로드하는 단계는 이번 기본 계획에 포함하지 않습니다. 필요하면 별도 일회성 가져오기 UI나 스크립트로 추가할 수 있습니다.