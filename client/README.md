# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Admin dashboard

See [docs/admin.md](docs/admin.md) and [server provisioning](../server/docs/admin.md). Copy .env.example for a separate API origin. VITE_API_URL defaults to same-origin /api. For UI testing, set VITE_ADMIN_PREVIEW=true and run the Vite development server on localhost: /admin opens without sign-in using browser-only sample data. Preview actions reset on page reload and never call the admin backend. Production builds always use the protected admin route. TanStack Query implements cached/cancellable reads through the shared axios instance outside the testing preview.
