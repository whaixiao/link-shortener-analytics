import { useState } from 'react';

/** Copia texto al portapapeles y recuerda qué clave se copió durante 2 s. */
export function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2000);
    } catch {
      // El portapapeles falla en contextos no seguros (http) o si el usuario lo deniega
      window.prompt('Copia el enlace manualmente:', text);
    }
  };

  return { copiedKey, copy };
}
