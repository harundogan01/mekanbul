"use client";

import { useEffect } from "react";

/**
 * Service worker'ı kaydeder. Geliştirme modunda kayıt yapılmaz; aksi halde
 * eski dosyalar önbellekte kalıp hata ayıklamayı zorlaştırabilir.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
      console.error("Service worker kaydı başarısız:", err);
    });
  }, []);
  return null;
}
