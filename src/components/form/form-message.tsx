export type Message = { text: string; ok: boolean } | null;

/**
 * Rückmeldung nach dem Speichern. Die Statusregion steht immer im DOM, nur der
 * Text wechselt: Regionen, die erst mit dem Text erscheinen, sagt VoiceOver auf
 * iOS oft nicht an. Leer liegt sie außerhalb des Flusses und schiebt nichts.
 * Fehler erscheinen als Alarm.
 */
export function FormMessage({ message }: { message: Message }) {
  return (
    <>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground empty:sr-only">
        {message?.ok ? message.text : null}
      </p>
      {message && !message.ok ? (
        <p role="alert" className="text-sm text-destructive">
          {message.text}
        </p>
      ) : null}
    </>
  );
}
