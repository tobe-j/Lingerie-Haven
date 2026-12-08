"use client";

import { useState, type FormEvent } from "react";
import { StackedLogo } from "./Logos";
import { useStore } from "./StoreProvider";

function LoginForm() {
  const { loginAdmin, closeModal, backend } = useStore();
  const [email, setEmail] = useState(
    backend === "local" ? "admin@lingeriehaven.ng" : "",
  );
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await loginAdmin(email.trim().toLowerCase(), password);
    setBusy(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="merchant-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-lh-plum/70 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="my-auto w-full max-w-sm rounded-sm border border-lh-border bg-white p-5 shadow-2xl sm:p-8">
        <div className="text-center mb-6 flex flex-col items-center">
          <div className="bg-white border border-lh-border rounded-sm p-2 mb-3">
            <StackedLogo className="h-28 w-auto" />
          </div>
          <span className="text-[10px] tracking-widest uppercase text-lh-magenta font-bold">
            Secure Merchant Access
          </span>
          <h3
            id="merchant-login-title"
            className="serif-title text-2xl font-semibold text-lh-purple mt-0.5"
          >
            Merchant Portal
          </h3>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[10px] uppercase tracking-[0.14em] text-lh-muted font-bold mb-1.5"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-11 border border-lh-border px-3 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
            />
          </div>
          <div>
            <label
              htmlFor="admin-password"
              className="block text-[10px] uppercase tracking-[0.14em] text-lh-muted font-bold mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-11 border border-lh-border px-3 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-12 py-3 bg-lh-purple text-white uppercase tracking-widest font-bold hover:bg-lh-purpleDark transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
          >
            Unlock Portal
          </button>
          <button
            type="button"
            onClick={() => closeModal("login")}
            className="w-full text-center text-lh-muted hover:text-lh-purple uppercase tracking-wider py-1"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminLoginModal() {
  const { modals } = useStore();
  return modals.login ? <LoginForm /> : null;
}
