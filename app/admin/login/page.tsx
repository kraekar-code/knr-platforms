import Image from "next/image";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { getSession } from "@/lib/admin/auth/session";

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="glass w-full max-w-md rounded-xl3 p-6 sm:p-8">
        <Image src="/logo.png" alt="KNR Platforms" width={120} height={28} className="h-7 w-auto brightness-0 invert" priority />
        <h1 className="mt-8 text-2xl font-bold text-white">Back office</h1>
        <p className="mt-2 text-sm text-mist">Connectez-vous pour accéder à la prospection.</p>
        <LoginForm />
      </div>
    </main>
  );
}
