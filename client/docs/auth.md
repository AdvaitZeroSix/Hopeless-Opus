# Authentication Pages — Feature Guide

> **Author**: Sasha Makam ([sashamakam](https://github.com/sashamakam))
> **Date modified**: 2026-09-17
> **Status**: Implemented
> **Classification**: client feature guide
> **Summary**: Documents the responsive login, signup, and password-recovery interface.
>
> **References — files this doc documents or depends on:**
> - Route table: `client/src/App.jsx`
> - Authentication page: `client/src/pages/AuthPage.jsx`
> - Related docs: [Client overview](./client-overview.md)
>
> **Change log:**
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

This version is a frontend demonstration. It validates form input and displays
success states, but it does not create accounts, authenticate users, send email,
or persist changed passwords. Those operations must be connected to the server's
authentication API before production use.

## 2. Routes and flows

### Login

`/login` and `/signin` open the login state. Email and password are required.
Submitting a valid form displays `Logged in!`. The password visibility control,
remember-me checkbox, signup link, and forgot-password link are keyboard
accessible.

### Signup

`/signup` and `/register` open the registration state. The form collects a team
ID; the team leader's name, email, phone, registration number, institute, and
delegate ID; the second player's corresponding details; and the team's password
and password confirmation. Required fields use native browser validation, and
the passwords must match before the page displays `Signed up!`.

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
- The success views are local UI states and do not represent a server response.
- No credentials or OTP values are written to local storage.
