# Realtime Chat

A group chat with one shared room. New messages, and people joining or leaving, show up for everyone without a refresh. The history stays in MongoDB.

Backend: Express 5, Socket.IO, Mongoose, TypeScript. Frontend: React 19, Tailwind, TypeScript.

**Live demo:** https://realtime-chat-9jyc.onrender.com (free hosting, so the first load can take about a minute)

![Three users chatting, with totals and the online list](docs/chat.png)

Users manage their own account through the API. Admins also get a page to add, edit and delete users.

## Setup

You need [Node.js 24](https://nodejs.org) and a MongoDB database, either local or a free [Atlas](https://www.mongodb.com/atlas) cluster.

### Backend

```bash
git clone https://github.com/Birendra16/realtime-chat-app.git
cd realtime-chat-app/backend
npm install
```

Copy `.env.example` to `.env` and fill in:

| Name | Value |
|---|---|
| `MONGODB_URI` | Connection string with a database name, such as `mongodb://localhost:27017/realtime-chat` or `mongodb+srv://USER:PASSWORD@HOST/realtime-chat` |
| `JWT_ACCESS_SECRET` | Random string, 32 characters or more |
| `JWT_REFRESH_SECRET` | A different one |

This prints a good secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start it. `http://localhost:3000/health` shows whether the database is connected.

```bash
npm run dev
```

### Frontend

In a second terminal, from the project folder:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and register. Use a private window for a second user.

If the backend is not on `http://localhost:3000`, set `VITE_API_URL` in `frontend/.env`.

### First admin

Registration only creates normal users. For an admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run this in `backend`:

```bash
npm run create-admin
```

## Tests

Run `npm test` in `backend` or `frontend`.

The backend tests send real HTTP requests and connect real Socket.IO clients to a temporary MongoDB, so they never touch your data. The first run downloads that MongoDB (about 590 MB on Windows, 80 MB on Linux). CI runs the same tests on every pull request.

## API

Everything is under `/api/v1`.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Public |
| POST | `/auth/refresh` | Refresh cookie |
| GET | `/auth/me` | Logged in |
| PATCH | `/auth/password` | Logged in |
| GET, POST | `/users` | Admin |
| GET, PATCH, DELETE | `/users/:id` | Owner or admin |
| GET | `/messages?before=&limit=` | Logged in |
| GET | `/stats` | Logged in |

Socket events:

| Event | Sent by | Data |
|---|---|---|
| `message:send` | Browser | `{ text, clientId }`, answered with the saved message or an error |
| `message:new` | Server | The saved message |
| `user:joined`, `user:left` | Server | `{ id, name }` |
| `users:online` | Server | Online users, sent after connecting and when a name changes |
| `stats:update` | Server | `{ totalMessages, totalUsers }` |
| `account:updated` | Server | No data. Your name, email or role changed, so load `/auth/me` again |

## Choices worth explaining

### Tokens are in cookies, not localStorage

Any script on the page can read localStorage. These cookies are httpOnly and `SameSite=Strict`, so scripts can't read them and other sites can't use them. The cost is that the page and the API must be on the same site, so Express serves the React build in production.

### Refresh tokens work once

Only the hash is stored. If an old token comes back, the server can't tell the owner from a thief, so the session ends for both. Two tabs can refresh at the same moment, so the old token still works for 10 seconds.

### A resent message is not saved twice

If the connection drops after sending, the browser can't know whether the message arrived. Each message carries an ID made in the browser, and a unique index on sender and ID rejects the second copy.

### History uses a cursor

With page numbers, every new message would move the pages while someone scrolls back. "Give me 50 messages before this one" doesn't have that problem.

## Known limits

- The online list and rate limits are in memory, so this runs on one server. More servers would need Redis and the Socket.IO Redis adapter.
- No email verification or password reset, because both need an email service.
- The socket belongs to the chat page, so an admin who opens the Users page shows as "left".

## Hosting

[render.yaml](render.yaml) describes the whole app as one service on [Render](https://render.com). Create a Blueprint from this repo and enter `MONGODB_URI` when asked.

`TRUST_PROXY_HOPS` is the number of proxies in front of the app. Too low, and all visitors share one login limit. Too high, and a visitor can fake their address to avoid it.
