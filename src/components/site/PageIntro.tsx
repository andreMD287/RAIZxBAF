import type { CSSProperties, ReactNode } from "react";
import { RiseText } from "../motion/RiseText";
import { H1 } from "../ui";

/** Encabezado de una página interior: el título sube palabra por palabra y luego la explicación. */
export function PageIntro({
  title,
  children,
  sticker,
}: {
  title: string;
  children: ReactNode;
  /** Una calcomanía opcional encima del título. */
  sticker?: ReactNode;
}) {
  return (
    <header className="rise-now flex flex-col items-start gap-5">
      {sticker}
      <h1 className={`${H1} max-w-[16ch] text-[clamp(2.75rem,8vw,6rem)]`}>
        <RiseText text={title} />
      </h1>
      <p className="rise-block max-w-[60ch] text-lg sm:text-xl" style={{ "--delay": "380ms" } as CSSProperties}>
        {children}
      </p>
    </header>
  );
}
