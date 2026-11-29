"use client";

import { useLayoutEffect, useState } from "react";
import { resetLearningProgress } from "@/app/[lang]/(app)/settings/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FormMessage } from "@/components/form/form-message";
import { useActionMessage } from "@/components/form/use-action-message";
import { Button } from "@/components/ui/button";
import { useDictionary } from "@/i18n/client";

/** „Lernstand zurücksetzen“: erst Rückfrage, dann löscht die Server Action den Lernstand. */
export function ResetProgress() {
  const t = useDictionary();
  const text = t.settings.resetProgress;
  const [open, setOpen] = useState(false);
  const { message, pending, run } = useActionMessage();

  // Next.js hält die Seite beim Verlassen mit ihrem Zustand vor (Activity): Die
  // Rückfrage soll beim Zurückkehren nicht offen stehen. Die Rückmeldung leert der Hook.
  useLayoutEffect(() => () => setOpen(false), []);

  function confirm() {
    run(async () => {
      // Die Rückfrage schließt nach der Antwort, auch wenn keine Verbindung besteht.
      try {
        return await resetLearningProgress();
      } finally {
        setOpen(false);
      }
    }, text.done);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{text.hint}</p>
      <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <AlertDialogTrigger render={<Button variant="destructive" size="xl" />}>
          {text.title}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{text.question}</AlertDialogTitle>
            <AlertDialogDescription>{text.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t.common.cancel}</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={confirm}>
              {text.confirm}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FormMessage message={message} />
    </div>
  );
}
