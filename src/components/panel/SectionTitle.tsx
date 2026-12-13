/** Título de una sección del panel, con lo que se hace en ella y su acción principal. */
export function SectionTitle({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.035em] text-balance sm:text-5xl">
          {title}
        </h1>
        {children && <p className="max-w-[64ch] text-muted-foreground">{children}</p>}
      </div>
      {action}
    </header>
  );
}
