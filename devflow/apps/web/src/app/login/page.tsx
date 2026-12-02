import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to review requirements, approve plans and keep delivery moving."
      footer={
        <>
          New to DevFlow AI?{" "}
          <Link href="/register" className="font-medium text-violet hover:underline">
            Create a workspace
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
