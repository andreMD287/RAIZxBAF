import type { CSSProperties } from "react";

/**
 * Texto cuyas palabras suben una tras otra desde una máscara. Se usa dentro
 * de <InView>, que es quien dice cuándo empezar. Quien usa lector de pantalla
 * recibe la frase completa, no palabra por palabra.
 */
export function RiseText({ text, delay = 0 }: { text: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`} className="rise-mask">
            <span
              className="rise-word"
              style={{ "--i": index, "--delay": `${delay}ms` } as CSSProperties}
            >
              {word}
              {index < words.length - 1 ? " " : ""}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
