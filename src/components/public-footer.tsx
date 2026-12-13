import { LanguageSwitch } from "@/components/language/language-switch";

/** Fuß der öffentlichen Seiten mit der Sprachwahl, der einzigen Client-Insel. */
export function PublicFooter() {
  return (
    <footer className="flex justify-end pt-16">
      <LanguageSwitch variant="compact" />
    </footer>
  );
}
