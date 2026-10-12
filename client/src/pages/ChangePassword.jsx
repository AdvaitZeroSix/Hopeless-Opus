import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { api, logout } from "../lib/api.js";
import ProtectedRoute from "../routes/ProtectedRoute.jsx";

function PasswordForm() {
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: (body) => api.post("/users/change-password", body),
    onSuccess: async () => {
      await logout();
      window.location.href = "/login";
    },
  });
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      setError("The new passwords do not match.");
      return;
    }
    setError("");
    mutation.mutate({
      currentPassword: form.get("currentPassword"),
      newPassword: form.get("newPassword"),
    });
  }
  return (
    <main className="grid min-h-screen place-items-center bg-admin-bg p-6 text-admin-ink">
      <section className="w-full max-w-md rounded-2xl border border-admin-line bg-white p-8">
        <KeyRound className="mb-5 text-admin-accent" size={30} />
        <h1 className="text-2xl font-semibold">Change your team password</h1>
        <p className="mt-3 mb-6 text-sm leading-6 text-admin-muted">
          Your administrator reset the shared password. Choose a new one for
          both team members, then sign in again.
        </p>
        <form onSubmit={submit} className="grid gap-4">
          {[
            ["currentPassword", "Shared Password"],
            ["newPassword", "New password"],
            ["confirmPassword", "Confirm new password"],
          ].map(([name, label]) => (
            <label key={name} className="grid gap-2 text-sm font-medium">
              {label}
              <input
                className="rounded-lg border border-admin-line p-3 outline-admin-accent"
                name={name}
                type="password"
                autoComplete={
                  name === "currentPassword"
                    ? "current-password"
                    : "new-password"
                }
                required
                minLength={name === "currentPassword" ? 1 : 8}
                maxLength={72}
              />
            </label>
          ))}
          {(error || mutation.error) && (
            <p role="alert" className="text-sm text-admin-danger">
              {error ||
                mutation.error.response?.data?.message ||
                "Password could not be changed. Try again."}
            </p>
          )}
          <button
            disabled={mutation.isPending}
            className="rounded-lg bg-admin-sidebar p-3 font-medium text-white disabled:opacity-50"
          >
            {mutation.isPending ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>
    </main>
  );
}
export default function ChangePassword() {
  return (
    <ProtectedRoute allowPasswordChange>
      <PasswordForm />
    </ProtectedRoute>
  );
}
