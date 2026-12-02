"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Field, FormError, inputClass } from "@/components/form-field";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to create your workspace right now.",
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormError message={error} />
      <Field label="Full name" htmlFor="name">
        <input
          id="name"
          type="text"
          autoComplete="name"
          required
          className={inputClass}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ada Lovelace"
        />
      </Field>
      <Field label="Work email" htmlFor="email">
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@company.com"
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        hint="8+ characters, letter and number"
      >
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
        />
      </Field>
      <Button type="submit" className="mt-2 w-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating workspace
          </>
        ) : (
          <>
            Create workspace
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
      <p className="text-center text-[12px] leading-5 text-ink/40">
        A workspace is created automatically. You can invite your team in a
        later phase.
      </p>
    </form>
  );
}
