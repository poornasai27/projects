# Trade Journal

A private, two-user trading journal. Each trade is saved as a numbered journal entry with the plan, discipline check, decisions, result and reflection.

**Stack:** React + Vite + Tailwind (client) · Node + Express + MongoDB Atlas (server) · JWT in an httpOnly cookie · Zod validation · bcrypt passwords.

## Project status

| Phase | Scope | Status |
|---|---|---|
| 1 | Backend: auth, trade CRUD, numbering, R-multiple, filters, strategies | ✅ |
| 2 | React app: login, dark UI, full 8-section New Trade form, autosave drafts, trade cards, view / edit / delete / duplicate | ✅ (this package) |
| 3 | Screenshot uploads (Cloudinary), Trade History page with all filters | Next |
| 4 | Dashboard (stats + 5 charts), Analytics, Calendar | Planned |
| 5 | Comparison page, PDF per trade, CSV export, light theme, monthly reports | Planned |
| 6 | Deployment guide and QA | Planned |

## Folder structure

```
trade-journal/
├── server/
│   ├── scripts/seedUsers.js           # creates the two accounts
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/               # auth, trade, strategy
│   │   ├── middleware/                # auth (JWT), errorHandler
│   │   ├── models/                    # User, Trade, Strategy
│   │   ├── routes/                    # auth, trade, strategy
│   │   ├── utils/                     # constants, tradeMetrics (R-multiple)
│   │   ├── validators/                # Zod schemas (final vs draft)
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── components/                # AppLayout, TradeCard, PointList, ui, trade-form/
    │   ├── context/                   # AuthContext, ToastContext
    │   ├── lib/                       # api, constants, format, tradeForm
    │   ├── pages/                     # Login, Journal, TradeForm, TradeDetail
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js                 # proxies /api to localhost:5000
    └── package.json
```

## Setup in VS Code

You need Node.js 18+ and a MongoDB Atlas cluster (free tier is fine).

### 1. MongoDB Atlas
1. Create a free cluster and a database user.
2. Under **Network Access**, add your IP (or `0.0.0.0/0` while developing).
3. Copy the connection string into `MONGODB_URI`.

### 2. Server

```bash
cd server
npm install
cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET
```

Generate a JWT secret with `openssl rand -hex 32` (or any 32+ character random string).

```bash
npm run seed                # creates the two accounts from the USER_* values
npm run dev                 # API on http://localhost:5000
```

### 3. Client

Open a second terminal:

```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173 and sign in with one of the seeded accounts.

## How the key features work

- **Trade numbers** are assigned per user (`#001`, `#002`…) on the server, with a unique index to prevent duplicates.
- **Drafts and autosave:** a new trade is saved as a draft 1.5 seconds after your last edit. Drafts can be partial. Pressing **Save trade** runs full validation and marks it final.
- **R-multiple** is computed on the server from entry, stop and exit prices, so it stays correct after edits. You can also enter your own **Actual R:R** in the result section.
- **Ownership:** every query is filtered by the logged-in user's ID. Opening another user's trade returns 404.
- **Duplicate** copies the plan (pre-trade analysis, entry conditions, price levels, strategy, tags) into a new draft. It does not copy results or notes.
- **Strategies:** create them inline from the New Trade form. Deleting one unlinks it from trades without deleting the trades.

## API reference

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Sign in (rate-limited) |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Current user |
| GET | `/api/trades` | List with `page`, `limit`, `sort`, `result`, `session`, `instrument`, `direction`, `discipline`, `status`, `from`, `to`, `search` |
| POST | `/api/trades` | Create (`status: "draft"` for partial data) |
| GET | `/api/trades/:id` | One trade |
| PUT | `/api/trades/:id` | Update |
| DELETE | `/api/trades/:id` | Delete |
| POST | `/api/trades/:id/duplicate` | Create a draft from a plan |
| GET / POST | `/api/strategies` | List / create strategies |
| DELETE | `/api/strategies/:id` | Delete a strategy |

## Notes for deployment (Phase 6)

- In development, Vite proxies `/api` to the Express server, so the auth cookie stays same-origin.
- If you host the client and API on different domains, the cookie needs `sameSite: 'none'` and `secure: true`. The simplest option is to serve the client with a rewrite that proxies `/api` to the API host, which keeps everything same-origin.
- Set `NODE_ENV=production`, `CLIENT_URL` to the client's public URL, and use a long random `JWT_SECRET`.
