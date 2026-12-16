# DevNexus
# DevNexus AI — frontend state and API integration starter

Designed for your existing Next.js 16 / React 19 / TypeScript project (currently
named DevNexus), using Zustand 4.x, TanStack Query 5.x, Supabase SSR,
next-themes, and browser fetch. The code does **not** implement database
migrations, API route handlers, FastAPI agents, Razorpay checkout, Stream
integration, Sandpack rendering or ImageKit storage itself.

## 1. Merge into your existing project

1. Commit your current work or copy it to a backup.
2. Extract this archive and merge the supplied `src/` paths into your project.
   Preserve unrelated files. Review each file before replacing existing code.
3. Keep your existing `src/store/draft.store.ts`, `ui.store.ts`, and
   `drive.store.ts` from our previous discussion. The new auth provider assumes
   they export `useDraftStore.clearUserDrafts(userId)`,
   `useUIStore.resetUI()`, and `useDriveStore.resetDrive()` via getState().
   The upload hook also assumes the drive store has updateUploadStatus and
   updateUploadProgress. If you changed any names, update these imports/actions.
4. Keep your existing `src/utils/supabase/client.ts` exporting createClient(),
   your async server.ts, and session refresh proxy. This starter uses browser
   Supabase Auth only; do not import your server.ts in a client component.
5. Keep your existing tsconfig alias `@/* -> ./src/*` (adjust if different).
6. Ensure these dependencies exist: `zustand`, `@tanstack/react-query`,
   `next-themes`, `@supabase/ssr`, `@supabase/supabase-js`.
   You already installed them; do not repeat major upgrades unnecessarily.
7. Move theme provider implementation to `src/providers/theme-provider.tsx`.
   The supplied `src/components/theme-provider.tsx` simply re-exports it to
   preserve your old imports. Do not mount two ThemeProviders.
8. Add the new AppProviders inside your root layout, replacing the old wrapper
   and any duplicate QueryClientProvider/AuthProvider. Keep existing fonts,
   metadata, stylesheet imports, body classes, Toaster, Navbar and other layout.
9. In the browser DevTools console remove the old insecure store once:
   `localStorage.removeItem("userStore")`. Remove old user store imports only after
   migrating consumers to Supabase Auth and useAuth().
10. Run `npx tsc --noEmit`, then `npm run build`, then `npm run dev`.
    Unimplemented routes will return 404; that is expected until you connect them.

## 2. Root layout integration

Do not replace your whole layout; make the following changes.

```tsx
import { AppProviders } from "@/providers/app-providers";

// Inside your existing RootLayout return:
<html lang="en" suppressHydrationWarning>
  <body>
    <AppProviders>
      {children}
      {/* Keep your existing Toaster and any other global UI here. */}
    </AppProviders>
  </body>
</html>
```

Keep root layout.tsx a Server Component. Remove the old client-mounted gate
from ThemeProvider; only theme-dependent controls (like mode-toggle.tsx) need
to wait for mounting before displaying selected theme values. Keep the old
theme-provider named export through the compatibility file if needed.

Providers: QueryProvider -> AuthProvider is essential because AuthProvider
clears the account-scoped query cache when the authenticated user changes.

## 3. Example use in a Client Component

```tsx
"use client";
import { useQuestions } from "@/hooks/queries/useQuestions";
import { useCreateQuestion } from "@/hooks/mutations/useCreateQuestion";
import { useAuth } from "@/providers/auth-provider";
import { useDraftStore } from "@/store/draft.store";

export function Questions() {
  const { user, isReady } = useAuth();
  const questions = useQuestions({ limit: 20 });
  const create = useCreateQuestion();
  if (!isReady || questions.isLoading) return <p>Loading...</p>;
  if (questions.isError) return <p>{questions.error.message}</p>;

  return (
    <div>
      <button disabled={!user || create.isPending} onClick={() => {
        if (!user) return;
        const draft = useDraftStore.getState().drafts[user.id]?.question;
        if (!draft || !draft.title.trim()) return;
        const submitted = { ...draft, tags: [...draft.tags] };
        create.mutate(submitted, {
          onSuccess: () => {
            // Only clear if the user has not edited the draft while awaiting the request.
            const current = useDraftStore.getState().drafts[user.id]?.question;
            if (current && JSON.stringify(current) === JSON.stringify(submitted))
              useDraftStore.getState().resetQuestionDraft(user.id);
          }
        });
      }}>Publish saved draft</button>
      {create.isError && <p>{create.error.message}</p>}
      {questions.data?.items.map(q => <h2 key={q.id}>{q.title}</h2>)}
    </div>
  );
}
```

All list results use `{ items, nextCursor }`. Example API responses are
typed in `src/types/api.ts`. This is a proposed contract — adapt service URLs,
HTTP methods and types to your real Drizzle models / API routes. The generic
API client does not validate responses at runtime; add Zod parsers if needed.

## 4. API route contract

All URLs are same-origin Next.js Route Handlers, which then use Drizzle and
external providers. Return JSON on success (or 204 for void delete operations).
Return a non-2xx HTTP response with `{ "message": "..." }` for errors.
Use verified Supabase identity from server-side auth, not user IDs passed by
the client for private operations. Public content/profile IDs are selectors,
not authorization credentials.

| Module | Endpoints |
| --- | --- |
| Questions | GET/POST /api/questions; GET/PATCH/DELETE /api/questions/:id; PUT /api/questions/:id/vote |
| Answers | GET/POST /api/questions/:id/answers; PATCH/DELETE /api/answers/:id; PUT /api/answers/:id/accept and /vote |
| Posts | GET/POST /api/posts; GET/PATCH/DELETE /api/posts/:id; PUT /api/posts/:id/like |
| Comments | GET/POST /api/comments; PATCH/DELETE /api/comments/:id |
| Profiles | GET /api/profiles/:id; GET/PATCH /api/profile (me); GET /api/profiles/:id/followers and /following; PUT /api/profiles/:id/follow |
| Bookmarks | GET/PUT /api/bookmarks |
| Feed | GET /api/feed (server uses Stream) |
| Notifications | GET /api/notifications; PATCH /api/notifications/:id; POST /api/notifications/read-all |
| Search | GET /api/search?q=...&mode=keyword/semantic/hybrid |
| Drive | GET /api/files; GET/PATCH/DELETE /api/files/:id; POST /api/folders; POST /api/files/upload; POST /api/files/empty-trash; GET /api/files/:id/download and /preview |
| Storage | GET /api/storage/usage |
| Billing | GET /api/subscription; POST /api/subscription/checkout and /cancel; GET /api/payments; GET /api/usage |
| AI history | GET/POST /api/ai/conversations; PATCH/DELETE /api/ai/conversations/:id; GET /api/ai/conversations/:id/messages |
| AI streaming | POST /api/ai/chat; POST /api/support/chat |
| Playground | GET/POST /api/playgrounds; GET/PATCH/DELETE /api/playgrounds/:id |
| Remote sandbox | POST /api/sandbox/execute |

Query filters are serialized into URL search params. Omitted parentId means
root for ordinary drive navigation; starred/trash define their own scope.
A requested folder-only listing has type=folder. All pagination uses cursor +
limit; the backend must supply an opaque nextCursor or null. A vote of 0
removes the current vote. Like/follow/bookmark use desired-state PUT requests.
Razorpay checkout must return subscriptionId and the public keyId; the client
should never mark the user premium based only on checkout success. Verified
webhooks are authoritative. After payment, invalidate subscription/payment/
usage queries or poll the subscription endpoint until the webhook completes.

Enforce access on the server:
- Free and paid: community, basic search, private Drive, website support RAG.
- Premium only: semantic/hybrid search, developer AI, community/private file
  RAG, playground/sandbox and AI web search. Queries have optional enabled flags
  for UI gates, but those are not security controls.
- Support bot is available in both plans. Guest access is enabled in the
  client starter; you may require login by setting authRequired to true in
  useSupportChat. Always enforce support-only scope and rate limits server-side.
- Authenticate every private route, check per-object ownership, subscription,
  quota, file limits and input validation. Use safe, same-origin mutation
  requests and server-side CSRF/origin protections where applicable. A browser
  User object or Zustand state is not proof of identity or entitlement.
- Never expose DB credentials, ImageKit private key, E2B key, Gemini key, Stream
  secret or Razorpay secret. Never execute model-produced code on the main server.
- Treat generated code, private uploads, AI RAG retrieval and community content
  as untrusted; sanitize rendering and enforce sandbox/network restrictions.
- Disable sensitive browser devtools logging in production (stores enable it
  only in development). Clear prior persisted passwords and avoid persisting
  private AI outputs or file objects. Query caches are in memory by default.

## 5. AI streaming protocol

This package chooses NDJSON, not SSE, as the stream contract. Your Next.js
routes should proxy the FastAPI response, enforce auth/plan limits before
launching expensive work, and return Content-Type: application/x-ndjson.
If you use SSE instead, change ai.service.ts's stream parser and event format.

Each line is a separate JSON object; every successful stream ends with one
done event. Example premium AI stream:

```json
{"type":"status","text":"Searching community posts"}
{"type":"delta","text":"The error is caused by "}
{"type":"delta","text":"an uninitialized variable."}
{"type":"done","result":{"message":{"id":"message-1","role":"assistant","content":"The error is caused by an uninitialized variable.","citations":[],"createdAt":"2026-12-14T12:00:00Z"}}}
```

Support bot's final event:

```json
{"type":"done","result":{"content":"Open My Drive, then select Trash.","citations":[]}}
```

For a handled stream failure send {"type":"error","message":"Request failed"}.
The server should persist the conversation/messages before sending done.
The premium store manages only active response and composer state, while
TanStack Query fetches saved conversations and messages. The support store
keeps temporary history in browser memory; the server must treat submitted
history as untrusted and bound its length. Do not pass private Drive contents
to the support RAG.

useSendMessage takes { conversationId, prompt, attachmentIds };
direct device attachments must first upload through an authorized upload route
to obtain attachment IDs. The attachment picker's selected records can live in
Zustand; FastAPI/Next.js must recheck ownership. On submission clear the
composer deliberately; avoid clearing a newer draft after a response finishes.
Call cancelAI() before switching conversations; call cancelSupportChat()
before resetting the support chat; call cancelExecution() before loading a
different playground. Account changes cancel tracked operations and reset stores.
Browser cancellation is not a guarantee of stopping provider billing or remote
execution; your backend must observe cancellation, clean up and reconcile usage.

## 6. ImageKit file upload

useUploadFile takes { uploadId, file, parentId, relativePath? }. Use your
existing Drive store addUploads(files), select a pending UploadItem and call
the mutation with its id and File. The upload service uses XMLHttpRequest to
report progress and a controller to cancel. The backend must authenticate all
requests, enforce storage quota, sanitize filenames and validate folder ownership,
upload to ImageKit as an authorized private asset, and store metadata via Drizzle.
Do not assume client-supplied relativePath is safe. For folder uploads, submit
each file with its webkitRelativePath and implement nested folder creation on
the server; empty-folder support needs a separate createFolder call.
For large uploads or restrictive hosting body limits, switch to a signed direct
ImageKit upload plus metadata finalization rather than proxying large files
through the Next.js route. Download/preview hooks fetch short-lived signed URLs
on explicit user action, rather than persisting URLs.

## 7. Development and verification notes

- This is an integration starter, not a drop-in complete application. Your
  repository and installed node_modules were not available here. The earlier
  three stores and Supabase client are assumed; they are not overwritten.
- All queries/mutations are written for TanStack Query 5. API paths and
  DTOs are proposals. Implement corresponding backend handlers and adjust
  schemas before using them.
- Separate fetch-based services from hooks: services send HTTP; queries cache
  server data; mutations update server data and invalidate related caches;
  Zustand handles temporary client state. No duplicate permanent state.
- React Hook Form + Zod still handle form validation. Use URL params for route
  filters if desirable.
- First integrate authentication, provider layout, questions and posts;
  connect Drive, billing, then the AI routes one module at a time.


# DevNexus AI — Zod validation package

17 TypeScript validation files (including index.ts) and a test suite. Designed
for your existing Next.js 16 / Zod 3.25.x setup and proposed client API contracts.
Merge src/validation/ into your existing project. Keep using React Hook Form,
Zustand for transient UI state, TanStack Query, Axios where desired, Supabase Auth
and Drizzle. Zod does not replace any of those.

## What changed in the original files

- question.validation.ts: removed QuestionStateSchema and
  NavigationQuestionStateSchema. Store methods are TypeScript interfaces, not
  external data. Removed votes, answers, views, user_id and authorEmail from
  creation/update DTOs. Use verified Supabase user.id and server-generated
  counters. Draft allows empty fields; publish requires valid content and tags.
  Creation uses title/description/tags/imageIds, matching question.service.ts.
  updateQuestionSchema accepts partial nonempty updates.
- schema.validation.ts: consistent username min 3/max 30, z.string().email()
  instead of emailRegex, new-password policy kept at 8+ and the requested
  uppercase/lowercase/number/special rules. Sign-in checks only nonempty password
  (do not block existing accounts that have a different password policy).
  Confirm fields match password but are not sent to Supabase. Removed
  redundant .required(). Kept the passwordUpdateScema spelling and original
  exported type aliases for existing form imports. Prefer the new
  passwordUpdateSchema name over time.
- user.validation.ts: removed the user/session store validators, imports of
  User/Session/AuthError and function schemas. Supabase manages authentication
  and its own session state. Profile patch includes actual editable fields.
  Optional social links are explicitly separate (extendedProfileSchema), because
  your earlier UpdateProfileInput DTO did not include them yet.

Migration: the old QuestionStateSchemaType, NavigationQuestionStateSchemaType,
UserStateSchemaType and sessionStateSchemaType exports are deliberately gone.
Do not retain old credential/session stores. Your new Zustand stores declare
their own TypeScript interfaces. If a component imports the old default schema,
change it to the relevant named schema. Old publishQuestionSchema imports still
exist, but its fields now use camelCase and do not include user_id. If you
temporarily need the old snake_case form fields, use legacyQuestionFormSchema
and legacyQuestionToInput() to adapt them to the canonical service payload.
For an update form, use camelCase directly; updateQuestionSchema is a PATCH
DTO, not a full required-fields form. User profile fields use displayName, bio,
tags, avatarUrl; use profile extension only after creating DTO/DB columns.

## Validation responsibilities

| File | Input |
|---|---|
| common.validation.ts | UUID, username, email, URLs, tags, pagination, shared limits |
| schema.validation.ts | Signup, login, reset/update password, email, optional OTP |
| question.validation.ts | Draft, publish, edit, vote, question filters |
| user.validation.ts | Profile, username, follow |
| answer.validation.ts | Create, edit, accept, vote |
| post.validation.ts | Create, edit, like, filter |
| comment.validation.ts | Create/edit comments and filters |
| bookmark.validation.ts | Set/remove bookmark and filters |
| feed.validation.ts | Feed pagination |
| notification.validation.ts | Notification list and mark read |
| search.validation.ts | Keyword/semantic/hybrid query and pagination |
| drive.validation.ts | File/folder metadata, upload sizes, names, paths, filters |
| ai.validation.ts | Chat, attachment IDs, conversation titles, support history |
| ai-stream.validation.ts | Optional validation of received NDJSON stream events |
| sandbox.validation.ts | Generated code artifacts, entry file and playground data |
| subscription.validation.ts | Plan selection, response shape, optional payment proof format |
| index.ts | Named re-exports |

## Use with React Hook Form

```tsx
"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createQuestionSchema, type CreateQuestionInput,
} from "@/validation/question.validation";
import { useCreateQuestion } from "@/hooks/mutations/useCreateQuestion";

export function QuestionForm() {
  const createQuestion = useCreateQuestion();
  const { register, setValue, handleSubmit, formState: { errors } } =
    useForm<CreateQuestionInput>({
      resolver: zodResolver(createQuestionSchema),
      defaultValues: { title: "", description: "", tags: [] },
    });

  return (
    <form onSubmit={handleSubmit((values) => createQuestion.mutate(values))}>
      <input {...register("title")} placeholder="Title" />
      <p>{errors.title?.message}</p>
      <textarea {...register("description")} />
      <p>{errors.description?.message}</p>
      {/* Replace with your TagComponent in the real UI. */}
      <button type="button" onClick={() => setValue("tags", ["react"], { shouldValidate: true })}>
        Add React tag
      </button>
      <p>{errors.tags?.message}</p>
      <button disabled={createQuestion.isPending} type="submit">Publish</button>
    </form>
  );
}
```

For schemas with differing input/output types (defaults, preprocessors or
transforms), use z.input<typeof schema> and z.output<typeof schema> explicitly.
The example uses the canonical createQuestion field names and matches the
previous service/mutation. You can connect the form to your Zustand draft
persistence without validating store methods.

## Use the same schema in a Next.js API route

The backend must validate again even if the UI used zodResolver.
Example validation function for a route — replace the final business logic with
your actual Drizzle schema and authorization rules.

```ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createQuestionSchema } from "@/validation/question.validation";

export async function validateCreateQuestion(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false as const, response: NextResponse.json(
      { message: "Unauthorized" }, { status: 401 }
    ) };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false as const, response: NextResponse.json(
      { message: "Invalid JSON" }, { status: 400 }
    ) };
  }

  const result = createQuestionSchema.safeParse(body);
  if (!result.success) {
    return { ok: false as const, response: NextResponse.json(
      { message: "Invalid question", errors: result.error.flatten().fieldErrors },
      { status: 400 }
    ) };
  }

  // Verify any image IDs are owned by the user and permitted for publication
  // before persisting. The actual route inserts with authorId: user.id;
  // never take an author ID from the client. Do not mutate database counters
  // based on the request body.
  return { ok: true as const, userId: user.id, input: result.data };
}
```

This is a helper, not a complete API handler. After a successful result,
perform authorization/business checks, insert the question using Drizzle
and return the real persisted DTO. For search filters call
searchSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams)).
For multipart uploads call await request.formData(), then construct an object
with file: form.get("file"), parentId: form.get("parentId") ?? null, and
relativePath: form.get("relativePath") ?? undefined before safeParse, using
the schema produced by createUploadFileSchema(verifiedPlan). Parent ID is
nullable for the root. For JSON patches, validate the route ID separately with
idParamsSchema, then validate the body. The actual service often accepts an
id in its argument but sends only the body fields over HTTP.

For your earlier NDJSON ai.service.ts parser, use aiStreamEventSchema.parse
or supportStreamEventSchema.parse on each parsed JSON line. This adds
runtime event checking; it does not by itself apply an overall stream size,
timeout or authorization limit. AI response message IDs assume database UUIDs;
the earlier README's "message-1" example was illustrative. Citations accept
HTTP(S) URLs or safe internal paths, but the UI still needs safe rendering.

## Security and project policy

- All internal IDs assumed UUIDs, as in your old question schema. Adjust
  idSchema if your actual Drizzle IDs differ. External provider IDs are opaque
  strings and must not be treated as UUIDs.
- Limits in VALIDATION_LIMITS are starter choices, not provider quotas. 5 MiB
  standard/20 MiB premium files, 5/10 MiB images, 20 AI attachments, up to 5
  question tags and a 50-item page limit. Premium image limits are checked
  only when imagesOnly is true. Review actual ImageKit/Vercel constraints.
- Tag lowercasing/duplicate rejection and >=1 question tag are choices. Rich
  Novel/TipTap content may be HTML or JSON. These schemas expect a string as
  in your service; they reject empty strings, not semantically empty rich text
  such as <p></p>. Validate the specific editor format and sanitize rendered
  content server-side. If using TipTap JSON, define a typed bounded JSON schema
  and update the question/answer/post DTOs before saving.
- The original auth schema requests a specific password complexity rule. This
  package preserves that for creation/reset, not login. Keep it consistent
  with Supabase Auth policy; Supabase remains authoritative. Six-digit OTP
  helper is optional and must match your actual configured OTP length. Never
  persist passwords or tokens in Zustand and never log submitted passwords.
- Zod validates shape, not identity or permission. Verify auth, ownership,
  uniqueness, quotas, subscription entitlements, target existence, allowed
  state transitions, file MIME/content, folder cycle prevention and rate
  limits independently on the server. Use server-generated storage keys,
  private file authorization and file scanning as appropriate. Do not trust
  filenames, relative paths or browser file MIME data. Validate size and
  request-body limits before reading large payloads; use direct signed upload
  for files exceeding hosting limits. For arbitrary source files, serve
  downloads safely rather than rendering uploaded HTML/JS on the app origin.
- Keyword search and website support RAG are available to both plans.
  Semantic/hybrid community search, developer AI, private file retrieval and
  sandbox require premium. Search schema accepts all modes structurally; server
  must check entitlement using verified Supabase account and DB subscription.
- Do not execute arbitrary AI output on your application server. Sandbox
  validation limits code sizes/path shape, not safety; enforce isolation,
  runtime allowlists, time/memory/network limits and server-side quotas.
- Checkout/cancel in the prior client contract have no body; do not call
  request.json() for a bodyless endpoint. Never use a client amount/plan/status
  as proof of payment. Optional signature schema checks format only; signature
  verification against provider data and verified raw-body Razorpay webhooks
  must be implemented server-side before granting premium.
- The FastAPI backend should independently enforce the corresponding limits
  and identities using Pydantic and authenticated service calls. Zod is
  JavaScript/TypeScript and does not automatically validate Python requests.

## Verify locally

You already had Zod 3.x and @hookform/resolvers. Confirm:

```powershell
npm list zod @hookform/resolvers
npx tsc --noEmit
```

Keep Zod 3 for this version of the package unless deliberately migrating the
rest of your app. To run the supplied optional tests from the project root:

```powershell
npx tsx --test tests/validation.test.ts
```

(Install or allow npx to retrieve tsx if not present.) The test uses Node's
File implementation, available on modern Node (your Node 22 is suitable).
The package has no dependencies besides Zod for validation; tests need Node
types/runtime and a TypeScript runner.

The files were based on your pasted schemas and the prior DevNexus client
contract, not a full inspection of your actual Next.js repository.

## Package verification

The standalone validation source and included tests were compiled with
TypeScript 5.9.3 in strict mode and Zod 3.25.76. All seven test groups passed.
The main parsed DTOs also passed compile-time assignment checks against
the preceding DevNexus client's src/types/api.ts contracts. These checks
do not replace integration testing in the actual Next.js repository.

# DevNexus — Drizzle database foundation

For Next.js 16 + Supabase Auth/PostgreSQL, Drizzle ORM, ImageKit, Stream Feeds, FastAPI/LangGraph and Razorpay. This bundle contains 35 application tables, their relations, an initial migration, configuration, seed scripts and isolated database tests. It does not implement API handlers, external integrations or UI.

## Install into your project

Back up your existing database and code first. The supplied initial migration assumes a fresh application database (Supabase's own auth schema already exists). Do not overwrite an existing Drizzle migration history or run this initial SQL blindly against existing application tables. For an existing database, reconcile the schemas and generate incremental migrations instead.

1. Merge `src/db/` into your project's `src/db/`. Keep `src/db/schema.ts` as a convenient barrel import.
2. Copy `drizzle.config.ts`, `drizzle/`, `sql/` and optionally `tests/` to the project root. The provided migration and snapshot belong together.
3. Install missing packages:

   ```powershell
   npm install drizzle-orm postgres dotenv server-only
   npm install -D drizzle-kit
   ```

   The schema was checked with drizzle-orm 0.45.4 and drizzle-kit 0.31.11.
4. Merge the two URL variables from `.env.db.example` into your existing `.env.local`. Obtain connection strings from Supabase Dashboard > Connect, replacing the password placeholder with your URL-encoded database password. Use the transaction pooler (6543) for Next.js runtime and direct connection or session pooler (5432) for migrations. These are database credentials, not the Supabase publishable key. Never expose them in NEXT_PUBLIC variables.
5. Run `sql/01-enable-extensions.sql` in the Supabase SQL Editor; ensure the actual pgvector extension schema is in the migration connection's search_path.
6. For a fresh application DB, apply the included migration from the project root:

   ```powershell
   npx drizzle-kit migrate
   ```

   The initial migration is already generated; you do not need to generate it again. If you decide to use only the TypeScript schemas on an entirely new migration history, generate first with `npx drizzle-kit generate --name=devnexus_initial`.
7. In Supabase SQL Editor run `sql/02-seed-plans.sql` and `sql/04-lock-down-data-api.sql`. Optionally run `sql/03-langgraph-checkpointer-schema.sql` when integrating Python checkpoints.
8. Run `npx tsc --noEmit` in the real project, and inspect with `npx drizzle-kit studio`.

## Schema map

| File | Application tables |
|---|---|
| profiles.ts | profiles, profile_tags |
| tags.ts | tags |
| questions.ts | questions, question_tags |
| posts.ts | posts, post_tags |
| answers.ts | answers |
| comments.ts | comments |
| engagement.ts | question_votes, answer_votes, post_likes, bookmarks, follows |
| notifications.ts | notifications |
| drive.ts | files, upload_reservations |
| media.ts | public_media, question_images, post_images |
| billing.ts | plans, subscriptions, payments, webhook_events |
| usage.ts | usage_counters |
| ai.ts | conversations, messages, message_attachments, playgrounds, sandbox_runs |
| vectors.ts | community_embeddings, website_documents, website_embeddings, private_file_embeddings |
| jobs.ts | outbox_jobs |

Other schema files define enums, shared columns and relations; they do not create more tables.

## Architecture and authorization

- Supabase manages auth.users, credentials, sessions and email verification. profiles.id references auth.users.id. Create a profile with the verified auth user ID during onboarding or with a carefully designed signup trigger. Never trust a browser-supplied author/user ID or store passwords/access tokens in app tables.
- Keep Drizzle in server-only modules. Browser Axios services call Next.js route handlers; handlers authenticate using Supabase, validate input using Zod, enforce ownership and plan entitlement, and execute Drizzle queries. TanStack Query caches API responses; Zustand holds UI state and drafts. Every app table enables RLS and the lock-down script removes browser Data API privileges. No direct browser CRUD policy is configured deliberately. A privileged DB connection can bypass RLS: server-side authorization is mandatory. Use least-privilege runtime roles for production, and protect any FastAPI access with verified identity and entitlement checks.
- Community data is authoritative in PostgreSQL. Stream receives feed events asynchronously through outbox_jobs; it is not the source of truth for question/like/bookmark records. Questions are Q&A; posts are normal community posts. Unique vote/like/follow keys prevent duplicate engagement. Compute vote score from vote values; update any denormalized counts transactionally or derive them. Full-text indexes are included for standard keyword search; keep a searchable plain-text projection if the editor stores rich JSON/HTML.
- Drive uses one files table for files and folders (parent_id adjacency list). It supports star/trash and nested folders. Database constraints protect owner links, but service code must validate that a parent is a folder, prevent longer cycles, respect quotas, manage subtree trash/restore/deletion and clean up ImageKit files. Use upload reservations to avoid quota races. Store private ImageKit identifiers/keys and generate authorized short-lived delivery URLs server-side. Public post images have separate public_media records; publish an explicit public asset rather than expose an arbitrary private file.
- Standard users can create posts/questions/answers, comment, engage, use keyword search, manage Drive files/folders, upload public post images and use the website support bot. Premium unlocks semantic/hybrid community search, developer AI, private file/image analysis, sandbox and AI extras. The support bot is independent from paid developer AI and must be available to both plans. A user without an active, unexpired subscription defaults to Standard. Seeded prices and quotas are illustrative portfolio defaults, not user-confirmed requirements. Enforce usage, plan limits and active subscription state on the server; verify Razorpay webhook signatures against the raw body, deduplicate events and update billing atomically. Never grant Premium based on a browser payment-success callback alone.
- AI conversation history is distinct from LangGraph checkpoint state. Use the conversation UUID as the thread_id after checking the authenticated owner. LangGraph's Python PostgreSQL checkpointer owns its checkpoint tables and migrations (PostgresSaver.setup() or async equivalent). Configure the private ai_checkpoints namespace via the checkpointer connection's search_path; grant only necessary permissions. Do not model or migrate these internal checkpoint tables with Drizzle.
- Three vector collections are separated by purpose: community embeddings for paid semantic search, website embeddings for the support bot (available to both plans) and private file embeddings for paid developer AI. All use 768-dimensional pgvector embeddings and record the model; configure the embedding provider to produce exactly 768 dimensions consistently, filter by model/ownership, and re-embed when changing models. Private retrieval must always filter by the verified user and allowed file IDs; exclude trashed or unauthorized content. Ensure website ingestion is restricted to approved site URLs. Use background jobs to embed or re-embed edited content and delete stale embeddings.
- Store sandbox run metadata and playground content, not arbitrary executed processes in PostgreSQL. The execution service must be isolated and enforce CPU/time/network/resource limits; never execute generated untrusted code in the Next.js or FastAPI application process.

## Using the database

Import only from server modules, for example:

```ts
import { db } from "@/db";
import { questions } from "@/db/schema";
import { desc } from "drizzle-orm";

const latestQuestions = await db
  .select()
  .from(questions)
  .orderBy(desc(questions.createdAt))
  .limit(20);
```

The API DTOs are separate from DB rows. Use a response mapper for camelCase names and ISO dates; do not expose internal billing, job, storage or private metadata by selecting all columns for public responses. For mutations, use authenticated IDs and scope filters in the query or transaction. Update old API/validation contracts where they differ from the new schema.

## Verification

The bundle's TypeScript schema compiled with strict checking and bundler module resolution. Drizzle Kit generated the included migration. An isolated PostgreSQL-compatible PGlite smoke test passed 7 checks, including 35-table creation, row constraints, RLS/table grants, vector search and cross-account ownership protection. This is not a test of a live Supabase project or a completed application.

To repeat the isolated test (optional):

```powershell
npm install -D @electric-sql/pglite@0.3.14
node --test tests/schema-smoke.mjs
```

The test creates a temporary auth.users stand-in only inside PGlite; never create or replace Supabase auth.users manually.
