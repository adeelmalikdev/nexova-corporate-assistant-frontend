# Nexova Corporate Assistant — Frontend

React frontend for the Nexova Corporate Assistant, a multi-domain RAG system for enterprise knowledge management. Employees query HR, Legal, Finance, and Engineering documents through a conversational AI interface.

Backend repository: [nexova-corporate-assistant](https://github.com/<your-username>/nexova-corporate-assistant)

## Key Features

- JWT authentication with forced password change on first login
- Role-based UI so users only see domains they have access to
- Real-time chat interface with agent trace visualization
- Shows which domains were consulted per query
- Source citations with similarity scores per response
- Conflict detection banner for contradicting domain answers
- Admin dashboard for employee registration and approval workflow
- Document ingestion interface for admins
- Responsive design that works on desktop and mobile

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| Styling | Tailwind CSS |
| HTTP | Fetch API |
| Auth | JWT stored in localStorage |

## Project Structure

```text
src/
├── api/          # API client functions
├── components/   # Reusable UI components
│   ├── auth/     # ProtectedRoute
│   ├── chat/     # ChatWindow, MessageBubble, AgentTrace, SourceCard, ConflictBanner
│   ├── admin/    # EmployeeTable, RegisterForm, PendingList
│   └── shared/   # Navbar, LoadingSpinner, DomainBadge
├── context/      # AuthContext
├── hooks/        # useChat, useEmployees
└── pages/        # LoginPage, ChatPage, ChangePasswordPage, admin pages
```

## Setup

```bash
git clone <repo-url>
cd nexova-frontend
npm install
cp .env.example .env
# Set VITE_API_URL to your backend URL
npm run dev
```

## Pages and Routes

| Route | Page | Access |
| --- | --- | --- |
| / | Redirects to /login or /chat | Public |
| /login | Login page | Public |
| /change-password | Forced password change | Authenticated |
| /chat | Main chat interface | Authenticated |
| /admin | Admin dashboard | hr_admin, admin |
| /admin/employees | Employee list and management | hr_admin, admin |
| /admin/register | Register new employee | hr_admin, admin |
| /admin/ingest | Document ingestion | admin only |

## Environment Variables

| Variable | Description |
| --- | --- |
| VITE_API_URL | URL of the FastAPI backend (default: http://localhost:8000) |

## Backend Connection

The frontend expects the backend running at `VITE_API_URL`.

All API calls include the `Authorization: Bearer {token}` header.

On a `401` response the user is automatically logged out.

## Screenshots

Login page, Chat interface, Admin dashboard

Add screenshots here.
