import { notFound } from "next/navigation";

// Tanımsız yolları [locale]/not-found.tsx sayfasına yönlendirir
export default function CatchAll() {
  notFound();
}
