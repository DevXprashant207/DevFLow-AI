import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Create workspace" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Set up a home for your team's requirements, plans and reviewable changes."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-violet hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
