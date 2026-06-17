# Portal IMBPC Backend - AI Agent Context

## Project Overview
This is a backend project for "Portal IMBPC" built with Cloudflare Workers. It processes incoming emails, uses Google's Gemini AI to parse the content into structured notices, and stores them in a Cloudflare D1 database. It also provides a REST API using the Hono framework.

## Tech Stack
- **Runtime**: Cloudflare Workers
- **Router**: Hono
- **Database**: Cloudflare D1 (SQLite)
- **Email Processing**: Cloudflare Email Routing & `postal-mime`
- **AI Integration**: Google Gemini API (`gemini-flash-latest` model)
- **Testing**: Vitest with `@cloudflare/vitest-pool-workers`

## Project Structure
- `src/index.js`: Main entry point. Defines Hono app and the `email` handler to process incoming messages.
- `src/routes/feed.js`: Hono sub-router for feed endpoints.
- `migrations/`: Contains D1 SQL migrations.
  - `0001_create_tables.sql`: Core schema (`users`, `classes`, `notices`, `tokens_classes`, `user_classes`).
- `wrangler.jsonc`: Cloudflare configuration (D1 bindings, `nodejs_compat` flag).

## Core Workflows
### Email Processing (`src/index.js`)
1. Receives email via Cloudflare Email Routing (`email` event).
2. Parses raw email with `postal-mime` to extract HTML and text content.
3. Fetches the list of active schedule names from the D1 `schedule` table.
4. Calls the Gemini API (`callAI`) passing the HTML body and active schedules. The AI analyzes if there are HTML comments (`<!-- ... -->`) present:
   - If **no HTML comments** are found, the email is flagged to be discarded (`should_discard: true`), and the process halts (with a placeholder to insert discarded emails in a future database table).
   - If **HTML comments are found**, the AI parses the target schedule names from them, alongside `relevance` and `expiration_timestamp`.
5. Inserts the resulting notices into the D1 `notices` table linked to the appropriate `schedule` IDs.

---

## Comment Convention (Mario's Rule)
All comments in the backend codebase (JavaScript) must follow the structured comment convention:
- **Separators**: Use fixed-width `=` separators (**68 characters of content** inside the comment) with sequential `{N}` step indicators for main sections, functions, and workflows.
- **No Redundant Comments**: Do **not** write comments where the code is self-explanatory or implicit. Avoid redundant inline comments on obvious imports, basic standard Hono setups, or simple object initializations. Only comment complex logic, D1 queries, and D1 database transactional behavior.

---

## Cloudflare Workers Guidelines

STOP. Your knowledge of Cloudflare Workers APIs and limits may be outdated. Always retrieve current documentation before any Workers, KV, R2, D1, Durable Objects, Queues, Vectorize, AI, or Agents SDK task.

### Docs
- https://developers.cloudflare.com/workers/
- MCP: `https://docs.mcp.cloudflare.com/mcp`

For all limits and quotas, retrieve from the product's `/platform/limits/` page. eg. `/workers/platform/limits`

### Commands
| Command | Purpose |
|---------|---------|
| `npx wrangler dev` | Local development |
| `npx wrangler deploy` | Deploy to Cloudflare |
| `npx wrangler types` | Generate TypeScript types |

Run `wrangler types` after changing bindings in `wrangler.jsonc`.

### Node.js Compatibility
https://developers.cloudflare.com/workers/runtime-apis/nodejs/

### Errors
- **Error 1102** (CPU/Memory exceeded): Retrieve limits from `/workers/platform/limits/`
- **All errors**: https://developers.cloudflare.com/workers/observability/errors/

### Product Docs
Retrieve API references and limits from:
`/kv/` · `/r2/` · `/d1/` · `/durable-objects/` · `/queues/` · `/vectorize/` · `/workers-ai/` · `/agents/`
