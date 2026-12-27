export default function CustomerDetailLayout({
  header,
  sidebar,
  children,
}) {
  const hasSidebar = Boolean(sidebar);

  return (
    <main className="amrit-customer-detail-page min-h-screen w-full overflow-x-clip bg-[#FAF9F5] px-2.5 py-3 font-sans text-[#20223A] antialiased sm:px-5 sm:py-5 lg:px-8 lg:py-6">
      <div className="mx-auto flex w-full max-w-[1520px] min-w-0 flex-col gap-3 sm:gap-4 lg:gap-5">
        {header && (
          <div className="w-full min-w-0">
            {header}
          </div>
        )}

        <div
          className={
            hasSidebar
              ? "grid w-full min-w-0 grid-cols-1 items-start gap-3 sm:gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-5 xl:grid-cols-[290px_minmax(0,1fr)]"
              : "block w-full min-w-0"
          }
        >
          {hasSidebar && (
            <aside className="w-full min-w-0 lg:sticky lg:top-5 lg:self-start">
              {sidebar}
            </aside>
          )}

          <section className="w-full min-w-0">
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
