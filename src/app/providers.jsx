import { AuthProvider } from "../features/auth/providers/AuthProvider";
import { LanguageProvider } from "../i18n/LanguageProvider";

export default function AppProviders({ children }) {
  return <LanguageProvider><AuthProvider>{children}</AuthProvider></LanguageProvider>;
}
