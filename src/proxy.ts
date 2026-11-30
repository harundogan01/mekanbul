import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // API, Next.js iç yolları ve uzantılı dosyalar (favicon.ico vb.) hariç tüm yollar
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
