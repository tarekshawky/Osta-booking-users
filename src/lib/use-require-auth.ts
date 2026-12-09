"use client";

import { useEffect } from "react";
import { useLocaleRouter } from "@/lib/language-context";
import { useAuth } from "./auth-context";

export function useRequireAuth() {
  const { token, loading } = useAuth();
  const router = useLocaleRouter();

  useEffect(() => {
    if (!loading && !token) {
      router.replace("/login");
    }
  }, [loading, token, router]);

  return { ready: !loading && !!token };
}
