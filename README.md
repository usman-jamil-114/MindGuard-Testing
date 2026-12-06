# MindGuard AI, FYP-1

A web-based mental health companion for university students. A student chats at any time; every message is
checked for signs of crisis; when the risk is high, an on-call counselor of the student's campus is alerted
and handles the case.

MindGuard is a support tool. It does not diagnose and it does not replace a therapist.

## What this milestone covers

Registration and login (email or university Google account), the student chat, crisis detection and
escalation, mood analysis, memory, the counselor console, and the admin screens for counselor approval,
on-call roster and agent prompts. The requirement-by-requirement list is in
[docs/FYP1-REQUIREMENTS.md](docs/FYP1-REQUIREMENTS.md).

## Where to look

```
apps/web/
  app/                 screens and API routes (Next.js App Router)
    (auth)/            register, verify, login, reset password, onboarding
    (student)/         chat and account
    counselor/         dashboard, cases, on-call settings
    admin/             approvals, on-call roster, prompts
    help/              helplines, open to everyone
  components/          UI, grouped by feature
  lib/                 server logic, grouped by feature
    auth/  chat/  crisis/  counselor/  admin/  shared/
  messages/            English and Roman Urdu text
packages/
  ai/src/
    agents/            crisis, mood, reply, memory
    pipeline/          context loading, LangGraph graph, saving results
    llm/               OpenAI client, prompts, output shapes, offline mock
  db/                  Prisma schema, migrations, seed
  shared/              rules used by both: validation, risk levels, encryption, email
evals/                 crisis test messages (`pnpm eval:crisis`)
```

## How one message is handled

1. `packages/ai/src/pipeline/context.ts` loads the background summary and recent messages.
2. The **crisis agent** (three assessments plus a keyword check) runs first. If the risk is not high, the **mood agent** runs next.
3. If the risk is high, `apps/web/lib/crisis/escalation.ts` opens a case and alerts the on-call counselors.
4. The **reply agent** writes the answer and streams it to the student.
5. The **memory agent** updates the mood trend and background summary. It is rule-based and takes no prompt.

The route that ties these together is `apps/web/app/api/chat/[id]/messages/route.ts`.

## Run it

Needs Node 20.19+, pnpm and a PostgreSQL 16 database with pgvector.

```powershell
pnpm install
```

Copy `.env.example` to `.env` and fill it in, then:

```powershell
pnpm db:setup
```

```powershell
pnpm dev
```

Open http://localhost:3000. The first admin account comes from the `SEED_ADMIN_*` values in `.env`.

- `AI_MOCK="1"` runs the agents with fixed offline answers. Remove it to use OpenAI.
- With no email provider set, verification codes are printed in the terminal.
- The Google button appears only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.
  The redirect URI is `http://localhost:3000/api/auth/callback/google`.

## Checks

```powershell
pnpm typecheck
```

```powershell
pnpm test
```
"# MindGuard-Testing" 
