interface ScreenLoadingSkeletonProps {
  view: 'list' | 'template' | 'list-categories' | 'categories' | 'brands'
}

export function ScreenLoadingSkeleton({ view }: ScreenLoadingSkeletonProps) {
  const catalog = view === 'categories' || view === 'brands' || view === 'list-categories'
  const title = view === 'list-categories' ? 'Categorias de listas' : view === 'categories' ? 'Categorias de produtos'
    : view === 'brands' ? 'Marcas de produtos' : 'Lista padrão mensal'
  const description = view === 'list-categories' ? 'Organize suas listas por finalidade, como Mercado, Escola ou Casa. As categorias de produtos são gerenciadas separadamente.' : view === 'categories'
    ? 'Crie e edite as categorias dos produtos das listas de compras e do modelo mensal.'
    : view === 'brands'
      ? 'Gerencie as marcas preferidas e alternativas dos produtos. Escolher uma marca continua opcional.'
      : 'Defina os produtos que você compra todo mês. Use este modelo para começar uma nova compra, sem precisar anotar tudo de novo.'

  return (
    <div aria-busy="true" className="space-y-6">
      <div className="surface-panel p-5 sm:p-7">
        <p className="mb-3 text-xs font-bold tracking-widest text-brand-700">
          {catalog ? 'SUA ORGANIZAÇÃO' : view === 'list' ? 'SUA LISTA DE COMPRAS' : 'SEU PLANEJAMENTO MENSAL'}
        </p>
        {view === 'list' ? (
          <div aria-hidden="true" className="h-9 w-2/3 max-w-sm rounded bg-slate-200 motion-safe:animate-pulse" />
        ) : <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>}
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
          {view === 'list' ? 'Planeje com calma. Leve só o que precisa.' : description}
        </p>
      </div>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        {view === 'list' && (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="surface-panel space-y-5 p-6">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-9 w-1/2 rounded bg-slate-200" />
                <div className="h-3 w-3/4 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}
        {catalog && <div className="h-3 w-48 rounded bg-slate-200" />}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="surface-panel p-5 sm:p-6">
            <div className="mb-6 h-6 w-40 rounded bg-slate-200" />
            {view === 'list' && <div className="mb-6 h-12 rounded-xl bg-slate-100" />}
            <div className="divide-y divide-slate-100">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center gap-3 py-4">
                  <div className="size-10 shrink-0 rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-2/3 rounded bg-slate-200" />
                    {!catalog && <div className="h-3 w-1/3 rounded bg-slate-100" />}
                  </div>
                  <div className="size-10 shrink-0 rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
          <div className={`surface-panel space-y-5 p-5 ${catalog ? 'order-first hidden sm:block xl:order-none' : ''}`}>
            <div className="h-6 w-2/3 rounded bg-slate-200" />
            {[0, 1, 2].map((field) => (
              <div key={field} className="space-y-2">
                <div className="h-4 w-1/2 rounded bg-slate-200" />
                <div className="h-12 rounded-xl bg-slate-100" />
              </div>
            ))}
            <div className="h-11 rounded-xl bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  )
}
