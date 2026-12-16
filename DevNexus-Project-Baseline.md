# DevNexus AI / DevNexus — agreed project baseline

**Purpose:** Persistent project reference for future design, code generation and reviews. The existing unfinished `DevNexus` project is being extended into a developer community, private cloud drive and AI workspace, built partly from the concepts in ImageKit Shop, Droply and the existing Stream chatbot. Primary goal: end-to-end portfolio/resume demo with around ten users, using free tiers and test-mode integrations where practical.

**Rule:** Read this baseline and the latest actual project files before proposing changes. Later explicit decisions supersede this document. The previously supplied ZIPs are historical starting points, not guaranteed to be the current local code. Never silently override a finalized decision, invent missing implementation, or claim a feature is complete merely because its types exist.

## 1. Finalized feature access

| Capability | Standard (free) | Premium (paid/demo) |
|---|---|---|
| Register/sign in, profiles, skills/tags, community | Yes | Yes |
| Doubt, discussion and suggestion publishing | Yes | Yes |
| Answers, accepted answers, votes, likes, comments, replies, bookmarks, follows | Yes | Yes |
| Personalized Stream feed and category filters | Yes | Yes |
| Keyword search and content-type filtering | Yes | Yes |
| Public image attachments on doubts, discussions, suggestions and answers, up to 10 per item | Yes | Yes |
| Private Drive: upload files/images, create nested folders, navigate, preview/download, star, trash, restore, permanently delete | Yes | Yes |
| Bottom-right website-only support bot using RAG on scraped website documentation | Yes | Yes |
| Developer AI chat and file/image/folder analysis, with relevant community posts if applicable | No | Yes |
| Semantic/hybrid community search | No | Yes |
| AI-generated code rendering/preview and sandbox | No | Yes |
| Developer AI conversation history and persistent agent state | No | Yes |

Standard users can upload images and manage their Drive; they cannot use paid developer AI to interact with their own files. The website support assistant must NOT be locked behind Premium. It uses website-specific RAG for website-related questions, not a general-purpose paid developer assistant. Paid user can attach local-device uploads or authorized existing profile Drive files/folders to the AI composer. Comments remain text-only by decision. Paid-only search/AI/sandbox restrictions must be enforced server-side, not just disabled in the UI. Prices, quotas and request limits in seed SQL are illustrative, not confirmed billing policy.

## 2. Technology decisions

- Next.js 16 App Router, React 19, TypeScript. Keep root layout a Server Component; client providers composed in AppProviders (PrimeReact if retained, next-themes, TanStack Query, AuthProvider; QueryProvider outside AuthProvider). Keep existing UI components/stack unless explicitly changed.
- Supabase Auth for authentication and actual user identity; Supabase PostgreSQL and Drizzle ORM with postgres.js for app tables. Do not introduce another password/user table or another auth provider. Supabase publishable key is supported; DB credentials stay server-only. Profiles reference auth.users.id. Automatic profile creation is still implementation work.
- Axios centralized instance/interceptor for application HTTP requests; shared api() wrapper and ApiError normalization with cancellations. Use TanStack Query for server state/cache/mutations and scoped per-account keys. The user's latest local report confirms centralized Axios for app API calls; older client ZIP uses an earlier wrapper and must not overwrite it. XHR may remain for upload progress, streaming may use an incremental transport, Supabase SDK for auth, Drizzle for server DB. Do not convert those by default.
- Zustand is for client UI state, drafts, Drive navigation/selection, AI workspace, sandbox and support widget state, not credentials, auth truth or duplicate server state. Persist drafts per user; clear account-specific in-flight requests, query cache, UI state and drafts on identity change/signout. Feed category selection is non-persistent and defaults to all.
- Zod validates payloads/filters/forms; validate untrusted inputs and ownership on server. Client service-boundary parse optional; TypeScript alone does not enforce runtime validation. Keep client type contracts aligned with validators and DB schema.
- Stream only for personalized activity feeds, not AI orchestration. PostgreSQL is authoritative; synchronize via reliable events/outbox. ImageKit stores actual public/private media; PostgreSQL stores IDs, URLs where public, ownership, metadata and hierarchy.
- LangChain/LangGraph for AI (planned Python/FastAPI backend); pgvector in Supabase for embeddings, separate community, website and private file collections. Current designed embedding dimension 768; keep embedding model/dimension consistent, filter by owner/model, re-embed on model change. LangGraph PostgresSaver.setup() manages its own checkpoint tables in private ai_checkpoints namespace; do not recreate these manually in Drizzle. Use authorized conversation UUID as thread_id. Razorpay test-mode subscription/payment flow with verified webhook events; no real charges unless explicitly requested. Sandbox must isolate execution and enforce resource/network/time limits.

## 3. Data model invariants

### Community content type
- Shared frontend contentType = doubt | discussion | suggestion. Database design: doubt is a row in questions and uses question/answer/vote flow; discussions and suggestions are posts.category (enum only discussion | suggestion). Existing posts default discussion. Do not redundantly put doubt in posts enum/table or create three category-specific tables.
- Shared types, Zod create/update/list/feed/search schemas, request services, TanStack query keys, and Zustand composer draft plus feed filter must all agree. Future composer routes doubt to createQuestion, other categories to createPost; feed/search results map questions to doubt and posts to their category. Category filters apply both to keyword and authorized semantic/hybrid results.
- Questions and answers allow votes; ordinary posts allow likes. Comments can target exactly one of question, answer or post. Unique engagement relationships prevent duplicates; vote changes are transactional. Only the question author may accept an answer to their question; one accepted answer per question. Bookmarks/follows, notifications and profile interests are included.

### Images and Drive
- Public media is stored once as metadata in public_media; question_images, post_images, answer_images are ordered relationship tables. Do not add a single imageUrl column directly to content tables or allow private Drive delivery URLs to leak into public media. Owner-linked composite FKs prevent attaching another user's media. Images: up to 10 positions per question/post/answer, validate UUIDs, duplicates, size/MIME and actual storage ownership. Update omitted imageIds means preserve; [] means remove all. Return ordered IDs/URLs as needed for edit/render. Both plans can use public attachments. Answer image drafts are scoped by user and question; clear on logout/composer reset.
- Drive files/folders share the files table with parentId and ownership, nested structure, starred/trash flags. Validate parent is a folder owned by the user, reject cycles, enforce storage quotas, reserve against concurrent uploads, handle recursive trash/restore/delete and ImageKit cleanup. Private authorized short-lived signed URLs; explicit public copy for published media. Server-authorize retrieval and folder expansion, including only allowed non-trashed content.

### Nested comments
- comments.parentCommentId nullable: null root, otherwise reply to a comment; supports deeper replies without a separate replies table. Composite foreign keys enforce same target as parent, reject self-parent, and cascade-delete descendants (current design). Creation sets parent/target; never allow clients to reparent existing comments or change target, preventing cycles. List root comments by default; fetch direct replies by parentCommentId with pagination. Include parentCommentId and direct replyCount in responses. Both plans support replies; no separate Zustand server-data store.

### Billing, entitlements and RAG
- A user without active/unexpired paid subscription defaults to Standard. Store plan config, subscriptions, payments, webhook events, usage counters. Check quotas atomically and verify webhooks server-side; duplicate events/payment callbacks must not activate or charge twice. Seed values in existing SQL are example values only.
- Separate community embeddings (Premium semantic search; can support relevant post retrieval in developer AI), website docs/embeddings (support both plans), and private file embeddings (Premium, owner-scoped). Approved website URLs, source citations where relevant, reindex changed content and remove stale/deleted embeddings. Support bot must never retrieve private user documents or unlock paid tools.
- Store AI conversations/messages/attachments, saved playgrounds and sandbox run metadata; binary files remain in ImageKit. Separate LangGraph checkpoint state. Do not expose other users' conversation IDs, files, tool traces or checkpoints.

## 4. Current database and project status (as reported in this conversation)

- User confirmed successful second migration after manual SQL dependency reordering. Source now has 36 application tables, including answer_images. First migration 0000_initial_schema, second 0001_add_nested_comments includes post_category, nested comments, answer_images and their required constraints. RLS enabled; answer_images revoke included in corrected second migration. Original 04-lock-down-data-api.sql may be rerun if there is doubt whether applied; actual execution of original revoke and plan seed has not been independently verified. Existing app tables remain server-only via Drizzle, no broad browser policies. A privileged DB role can bypass RLS, so each route must authenticate/authorize explicitly.
- DB schema modules: enums/shared, profiles/tags, questions/posts/answers/comments, engagement/notifications, drive/media, billing/usage, ai/vectors/jobs, relations and barrel exports. Auth belongs to Supabase auth schema, not app table list.
- Do not delete migration history or reset the DB to fix one migration. Generate and migrate after reviewing SQL. Ensure referenced unique constraints are created before composite foreign keys; this was the cause of today's failed second migration. Verify exit code, migration log and actual new columns/tables. Existing generated migration artifacts must stay consistent. New tables need explicit grants/access review. For migrations use direct connection/session pooler; runtime transaction pooler with prepare:false. Encode DB passwords correctly, never expose them.
- Client/type/validation/store/provider foundations exist; latest local source is not independently available in full. Actual API route handlers, frontend selection/composer wiring, ImageKit operations, Stream sync, AI execution, sandbox, billing, and end-to-end tests are not confirmed implemented. Do not confuse readiness of contracts with full working functionality.

## 5. Mandatory future-change checklist

Before returning a change, compare it against all affected layers:
1. Free vs paid feature matrix and existing decisions; ask before changing scope/limits/behavior.
2. DB columns/enums/constraints/FKs/indexes, relations/barrel exports, migration dependency order, data backfill/defaults, grants/RLS; no destructive changes without approval.
3. Zod create/edit/filters/drafts, TypeScript request and response contracts, centralized Axios services and error handling.
4. TanStack Query keys (include filters/account), stale data/invalidation/refetch and mutations; Zustand drafts/UI reset/persistence only when relevant.
5. Route handlers: authenticated server identity and ownership, plan gates, pagination, rate/size limits, race conditions, idempotency, authorization; never trust client-supplied author IDs. Check dependent records, deletion effects and integration consistency.
6. Frontend wiring, loading/empty/error states, private/public visibility, active account changes, and integration with Stream/ImageKit/AI as applicable.
7. Test impacted feature in both plans, create/read/update/delete where applicable, invalid/duplicate inputs, cross-account access, attachments and nested hierarchy, migration application. Distinguish automated test, local inspection, and unverified assumptions. Explicitly flag remaining work.

Communication preference: when asked for code, provide exact file-by-file changes, preserving existing exports/signatures when possible; no unnecessary ZIPs or extra explanation. When existing file contents are unavailable, request them or label precise patches, rather than pretending to have verified whole files. State only the commands needed after changes. Maintain this baseline with user-approved changes and use it on future turns.
