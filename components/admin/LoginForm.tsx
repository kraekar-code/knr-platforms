"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { fieldClass, labelClass, primaryButtonClass } from "./styles";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
      });
      if (res.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "La connexion a échoué. Réessayez.");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    }
    setPending(false);
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4">
      <label className="block">
        <span className={labelClass}>E-mail</span>
        <input name="email" type="email" required autoComplete="username" className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>Mot de passe</span>
        <input name="password" type="password" required autoComplete="current-password" className={fieldClass} />
      </label>
      <p role="alert" className="min-h-5 text-sm text-coral">
        {error}
      </p>
      <button type="submit" disabled={pending} className={`${primaryButtonClass} w-full`}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
