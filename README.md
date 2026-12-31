# DevNexus

DevNexus is a full-stack developer collaboration platform designed to bring technical discussions, knowledge sharing, professional networking, cloud storage, and AI-powered developer tools into a single ecosystem.

The platform enables developers to ask questions, share ideas, discover other developers, collaborate through real-time messaging, and access intelligent tools that improve their development workflow.

> 🚧 DevNexus is currently under active development.

## 🚀 Features

### Developer Community

- Publish doubts, discussions, and suggestions.
- Answer technical questions and accept solutions.
- Nested comments, replies, voting, and likes.
- Bookmark, repost, and share community content.
- Rich-text editor with syntax-highlighted code blocks.
- Automatic hashtag extraction and technology-based tagging.
- Personalized activity feeds.
- Keyword-based content search and filtering.
- In-app notifications.

### Developer Networking

- Personalized developer profiles.
- Technology interests and skill-based discovery.
- Follow and connect with other developers.
- Developer recommendations.
- Public profiles and contribution history.
- Real-time private messaging using Stream Chat.

### Authentication and Security

- Supabase Authentication.
- Email OTP verification and password recovery.
- Server-side authentication and authorization.
- PostgreSQL Row Level Security.
- Zod-based input validation.
- Distributed API rate limiting using Upstash Redis.
- Centralized API error handling.

### Cloud Storage — Planned

- Private cloud storage powered by ImageKit.
- File and folder management.
- Nested directory structures.
- File previews and downloads.
- Storage quota management.
- Starred files, trash, and recovery.
- AI-powered file and document analysis.

### AI Workspace — Planned

- Agentic AI workflows using LangChain and LangGraph.
- Retrieval-Augmented Generation (RAG).
- Semantic and hybrid search using pgvector.
- Context-aware developer assistance.
- Document and code analysis.
- Persistent conversation history and agent state.
- AI-generated code previews and execution sandbox.
- Website-specific AI support assistant.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS, shadcn/ui, Radix UI, PrimeReact |
| Backend | Next.js Route Handlers, Server Actions |
| Database | PostgreSQL, Supabase |
| ORM | Drizzle ORM |
| Authentication | Supabase Auth |
| Server State | TanStack Query |
| Client State | Zustand |
| HTTP Client | Axios |
| Validation | Zod |
| Rich-Text Editor | Tiptap, Novel, Lowlight |
| Caching and Rate Limiting | Upstash Redis |
| Activity Feeds | Stream Feeds |
| Real-Time Messaging | Stream Chat |
| Cloud Storage (Planned) | ImageKit |
| AI Orchestration (Planned) | LangChain, LangGraph |
| AI Backend (Planned) | Python, FastAPI |
| Vector Database (Planned) | PostgreSQL, pgvector |
| Payments (Planned) | Razorpay |

## 🏗️ System Architecture

DevNexus follows a modular, layered architecture with separation between presentation, business logic, data access, and external integrations.

```mermaid
flowchart TD
    A[Next.js Frontend] --> B[Client Services]
    B --> C[Axios API Client]
    C --> D[Next.js API Routes]

    A --> E[TanStack Query]
    A --> F[Zustand]

    D --> G[Authentication and Authorization]
    G --> H[Redis Rate Limiting]
    H --> I[Business Logic]

    I --> J[Drizzle ORM]
    J --> K[(Supabase PostgreSQL)]

    K --> L[Transactional Outbox]
    L --> M[Background Worker]
    M --> N[Stream Feeds]

    A --> O[Stream Chat SDK]
    D --> O

    I -. Planned .-> P[ImageKit]
    I -. Planned .-> Q[FastAPI AI Backend]
    Q -. Planned .-> R[LangChain and LangGraph]
    R -. Planned .-> S[(pgvector)]
```

## ⚙️ Engineering Concepts

DevNexus incorporates several backend engineering and system design principles beyond traditional CRUD operations.

### Transactional Outbox Pattern

Persists application data and corresponding integration jobs within the same PostgreSQL transaction to support reliable synchronization with external services.

### Distributed Rate Limiting

Uses Upstash Redis to enforce operation-specific API request limits across multiple application instances.

### Rich-Text Architecture

Stores structured editor content using PostgreSQL JSONB alongside searchable plain-text representations, supporting rich formatting, keyword search, and future AI retrieval.

### Idempotent Operations

Uses unique constraints, deduplication keys, and explicit mutation states to prevent unintended duplicate operations.

### Relational Database Design

Uses normalized schemas, foreign keys, indexes, composite constraints, and self-referencing relationships to maintain data integrity.

### Storage Reservations — Planned

Designed to prevent race conditions and enforce storage quotas during concurrent file uploads.

### Eventual Consistency

Uses asynchronous processing to synchronize authoritative PostgreSQL data with downstream services.

## 📂 Project Structure

```text
devNexus/
├── drizzle/              # Database migrations
├── public/               # Static assets
├── scripts/              # Workers and utility scripts
├── src/
│   ├── app/              # App Router pages and API routes
│   ├── components/       # Reusable UI components
│   ├── constants/        # Application constants
│   ├── db/               # Database configuration and schemas
│   ├── helper/           # Shared helper functions
│   ├── hooks/            # Query and mutation hooks
│   ├── lib/              # Shared libraries and configurations
│   ├── providers/        # Application-level providers
│   ├── services/         # Client-side API services
│   ├── sql/              # Database scripts
│   ├── store/            # Zustand state management
│   ├── types/            # TypeScript definitions
│   ├── utils/            # Utility functions
│   ├── validation/       # Zod validation schemas
│   └── proxy.ts          # Request and session handling
├── drizzle.config.ts
├── package.json
└── README.md
```

## 🔐 Access Model

DevNexus is designed around two access tiers.

| Feature | Standard | Premium |
|---|:---:|:---:|
| Developer Community | ✅ | ✅ |
| Developer Networking | ✅ | ✅ |
| Real-Time Messaging | ✅ | ✅ |
| Keyword Search | ✅ | ✅ |
| Private Cloud Storage | ✅ | ✅ |
| Website Support Assistant | ✅ | ✅ |
| Semantic Search | ❌ | ✅ |
| AI Developer Workspace | ❌ | ✅ |
| AI-Powered File Analysis | ❌ | ✅ |
| Code Execution Sandbox | ❌ | ✅ |

Cloud storage, AI features, and subscription enforcement are part of the planned development roadmap.

## 💻 Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root and configure the required credentials for PostgreSQL, Supabase, Upstash Redis, and Stream.

Never commit environment files containing private credentials.

### 3. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Start the Outbox Worker

```bash
npm run worker:outbox
```

### 5. Type Checking and Production Build

```bash
npx tsc --noEmit
npm run build
```

## 📌 Development Roadmap

- [x] Application architecture and database foundation
- [x] Authentication and user management
- [x] Developer community
- [x] Rich-text publishing
- [x] Developer discovery and networking
- [x] Distributed API rate limiting
- [x] Transactional outbox implementation
- [x] Content search and filtering
- [x] In-app notifications
- [X] Complete real-time messaging integration and testing
- [ ] ImageKit cloud storage integration
- [ ] AI workspace using LangChain and LangGraph
- [ ] Semantic search and RAG
- [ ] Code execution sandbox
- [ ] Subscription and payment integration
- [ ] End-to-end testing and production deployment

## 👨‍💻 Author

**Swarup Tripathy**

Developed as a full-stack engineering project exploring modern web development, distributed systems, relational database design, cloud integrations, and agentic AI architecture.