"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const handleLogin = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Gloria</h1>
          <p className="mt-2 text-muted-foreground">
            同棲カップル用の家計簿アプリ
          </p>
        </div>
        <Button onClick={handleLogin} size="lg">
          Googleでログイン
        </Button>
      </div>
    </div>
  );
}
