import Image from "next/image";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { login } from "../actions";

export default function LoginPage() {
  return (
    <main className="wrap flex flex-1 flex-col items-center justify-center py-16">
      <Image src="/brand/logo-mark.png" alt="" width={469} height={374} className="h-14 w-auto" priority />
      <h1 className="display mt-6 text-4xl">Luxuryboma admin</h1>
      <ActionForm action={login} className="mt-8 w-full max-w-sm">
        <label htmlFor="password" className="text-sm text-mute">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field mt-2" />
        <div className="mt-5">
          <Submit busy="Signing in…">Sign in</Submit>
        </div>
      </ActionForm>
    </main>
  );
}
