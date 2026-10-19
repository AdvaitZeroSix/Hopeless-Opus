# Authentication Pages — Feature Guide

> **Author**: Sasha Makam ([sashamakam](https://github.com/sashamakam))
> **Date modified**: 2026-10-19
> **Status**: Implemented
> **Classification**: client feature guide
> **Summary**: Documents the responsive login, signup, and password-recovery interface, and how the session token is kept alive.
>
> **References — files this doc documents or depends on:**
> - Route table: `client/src/App.jsx`
> - Authentication page: `client/src/pages/AuthPage.jsx`
> - API client and token refresh: `client/src/lib/api.js`
> - Related docs: [Client overview](./client-overview.md)
>
> **Change log:**
> - 2026-10-19 sparrow7559 — open registration: Team ID and delegate ID are now generated server-side; registration number and institute are no longer collected.
> - 2026-10-07 sashamakam — unified overview actions, emailed shared passwords, team deletion and checkpoint editing.
> - 2026-10-06 sashamakam — admin landing and mandatory shared-password change.
> - 2026-10-05 sparrow7559 — documented the session: Bearer token on every request, refresh-and-retry on 401, redirect to `/login` when the refresh fails (replaces the 5-minute `tokenRefresh.js` timer)
> - 2026-09-17 Sasha Makam — redesigned registration as a two-player team profile form
> - 2026-09-16 Sasha Makam — moved authentication styling into Tailwind classes in `AuthPage.jsx`
> - 2026-09-16 Sasha Makam — added the login, signup, and password-recovery interface

---

## 1. Overview

The authentication pages provide a responsive, accessible frontend for signing
in, creating an account, and recovering a forgotten password. The visual system
uses the project's warm brown and gold palette, serif headings, and a centered
card that adapts to desktop and mobile screens.

All authentication-specific styling lives in static Tailwind utility classes in
`AuthPage.jsx`; the feature does not use a separate stylesheet.

Login and signup call the server (`POST /api/users/login`,
`POST /api/users/register`) through `src/lib/api.js`. Password recovery is still
a frontend demonstration: it does not send email or persist changed passwords.

## 2. Routes and flows

### Login

`/login` and `/signin` open the login state. Email and password are required.
Submitting a valid form displays `Logged in!`. The password visibility control,
signup link, and forgot-password link are keyboard accessible.

### Signup

`/signup` and `/register` open the registration state. The form collects the
team leader's name, email, and phone; and the team's password and password
confirmation. A **Solo / Team of two** switch (default: Team of two) shows the
second player's details; a solo team sends no `player2`. When `player2` is
sent, the server requires its name and email. Required fields use native
browser validation, and the passwords must match before the page displays
`Signed up!` along with the server-generated Team ID (pattern `TEAMxxxxx`),
which the team needs to log in. The server also generates a unique delegate ID
per team member; registration number and institute are no longer collected.

The login page links to `/register` using the label **Register here**. The
registration page links back to `/login` using **Sign in**.

### Password recovery

Password recovery is divided into three screens:

1. Enter an email address and select **Send OTP**.
2. Enter a six-digit numeric verification code and select **Verify OTP**.
3. Enter and confirm a new password, then select **Reset password**.

Users can return from the OTP screen to change their email and can return from
the password screen to re-enter the OTP. The email and OTP remain available when
moving backward one step. A completed reset returns to login with the email
pre-filled and a visible success message.

## 3. State, validation, and limitations

- `mode` selects login, signup, email entry, OTP verification, or password reset.
- A single controlled `form` object stores team, participant, OTP, and password values.
- Native browser validation enforces email format, required fields, minimum
  password length, and an exactly six-digit OTP.
- React validation rejects mismatched password and confirmation values.
- The password-recovery success views are local UI states and do not represent a server response.
- No passwords or OTP values are written to local storage.

## 4. Session and token refresh

- A successful login or signup stores the 15-minute access token as
  `localStorage.token` and the user as `localStorage.user`. The server also sets
  an `httpOnly` refresh-token cookie that scripts cannot read.
- Every request goes through the single axios instance in `src/lib/api.js`; a
  request interceptor attaches `Authorization: Bearer <token>`.
- When a request with a token gets a 401, the response interceptor calls
  `POST /api/users/refresh` once, stores the new access token, and retries the
  request. Requests that fail together share that one refresh call.
- The login, register, refresh, and logout calls are never retried, and each
  request retries at most once, so a bad token cannot loop.
- If the refresh fails (the refresh cookie expired or was cleared), the token and
  user are removed and the browser goes to `/login`.

## Admin recovery extension

Admins land at /admin after login; teams requiring a shared-password change land at /change-password. Both emails use the same team password. Admin reset ends old sessions; verified password change is mandatory before play. AuthContext reads the current server identity and observes credential events; the guard does not trust a locally cached role. See [admin.md](./admin.md).

Overview now generates and emails the same shared temporary password to both registered members after confirmation; no separate admin recovery page is used. The player change-password page remains for choosing the final shared password.
