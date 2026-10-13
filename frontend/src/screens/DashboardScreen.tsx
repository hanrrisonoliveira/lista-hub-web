import { useRef } from 'react'
import { Icon } from '../components/Icon'
import { SummaryCard } from '../components/SummaryCard'
import type { ShoppingList } from '../types/shopping'

interface DashboardScreenProps {
  lists: ShoppingList[]
  templateCount: number
  onOpenList: (id: string) => void
  onCreateList: () => void
  onOpenTemplate: () => void
  onDeleteList: (id: string) => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function DashboardScreen({
  lists,
  templateCount,
  onOpenList,
  onCreateList,
  onOpenTemplate,
  onDeleteList,
}: DashboardScreenProps) {
  const carouselRef = useRef<HTMLUListElement>(null)
  const drag = useRef<{ x: number; scrollLeft: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const isCarousel = lists.length > 2

  function scrollLists(direction: number) {
    const carousel = carouselRef.current

    if (!carousel) return
    carousel.scrollBy({
      left: direction * ((carousel.firstElementChild?.clientWidth ?? carousel.clientWidth) + 16),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }

  const items = lists.flatMap((list) => list.items)
  const purchased = items.filter((item) => item.purchased).length
  const pending = items.length - purchased
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const completed = lists.filter(
    (list) => list.items.length > 0 && list.items.every((item) => item.purchased),
  ).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="mb-3 text-xs font-bold tracking-widest text-sage-700">
            SEU PLANEJAMENTO EM UM SÓ LUGAR
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Suas compras, em ordem.
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Uma visão geral para planejar melhor o próximo mercado.
          </p>
        </div>
        <button className="primary-button" onClick={onCreateList}>
          <Icon name="plus" />
          Nova lista
        </button>
      </div>
      <section aria-label="Resumo de todas as compras" className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="Listas de compras"
          value={String(lists.length).padStart(1, '0')}
          detail={`${completed} concluídas · ${lists.length - completed} em planejamento`}
          variant="items"
        />
        <SummaryCard
          label="Produtos pendentes"
          value={String(pending).padStart(1, '0')}
          detail={`${purchased} comprados de ${items.length} produtos`}
          variant="purchased"
        />
        <SummaryCard
          label="Total estimado"
          value={currency.format(total)}
          detail="soma de todas as listas de compras"
          variant="total"
        />
      </section>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          aria-labelledby="dashboard-lists-title"
        >
          <div className="mb-6">
            <h2 id="dashboard-lists-title" className="text-xl font-bold">
              Suas listas
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Escolha uma lista para ver os produtos e continuar sua compra.
            </p>
          </div>
          {isCarousel && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <p id="lists-carousel-help" className="text-xs text-slate-500">
                Arraste para o lado para ver mais listas.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Ver listas anteriores"
                  aria-controls="dashboard-lists"
                  onClick={() => scrollLists(-1)}
                  className="flex size-11 items-center justify-center rounded-xl border border-slate-200 text-sage-800 hover:bg-sage-50"
                >
                  <Icon name="arrow" className="rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label="Ver próximas listas"
                  aria-controls="dashboard-lists"
                  onClick={() => scrollLists(1)}
                  className="flex size-11 items-center justify-center rounded-xl border border-slate-200 text-sage-800 hover:bg-sage-50"
                >
                  <Icon name="arrow" />
                </button>
              </div>
            </div>
          )}
          {lists.length === 0 ? (
            <div className="py-12 text-center">
              <Icon name="basket" className="mx-auto mb-4 size-10 text-sage-700" />
              <h3 className="font-semibold">Comece seu planejamento</h3>
              <p className="mt-2 text-sm text-slate-600">
                Crie uma lista para organizar sua próxima compra.
              </p>
              <button className="primary-button mt-5" onClick={onCreateList}>
                <Icon name="plus" />
                Criar primeira lista
              </button>
            </div>
          ) : (
            <ul
              id="dashboard-lists"
              ref={carouselRef}
              aria-describedby={isCarousel ? 'lists-carousel-help' : undefined}
              className={
                isCarousel
                  ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 cursor-grab'
                  : 'grid gap-4 sm:grid-cols-2'
              }
              onPointerDown={(event) => {
                suppressClick.current = false
                if (!isCarousel || event.pointerType !== 'mouse' || event.button !== 0) return
                drag.current = {
                  x: event.clientX,
                  scrollLeft: event.currentTarget.scrollLeft,
                  moved: false,
                }
              }}
              onPointerMove={(event) => {
                const start = drag.current

                if (!start) return
                const distance = event.clientX - start.x

                if (!start.moved && Math.abs(distance) < 6) return

                if (!start.moved) {
                  start.moved = true
                  event.currentTarget.setPointerCapture(event.pointerId)
                  event.currentTarget.style.scrollSnapType = 'none'
                  event.currentTarget.style.cursor = 'grabbing'
                }

                suppressClick.current = true
                event.currentTarget.scrollLeft = start.scrollLeft - distance
              }}
              onLostPointerCapture={(event) => {
                drag.current = null
                event.currentTarget.style.scrollSnapType = ''
                event.currentTarget.style.cursor = ''
              }}
              onPointerUp={() => {
                drag.current = null
              }}
              onPointerCancel={() => {
                drag.current = null
              }}
              onPointerLeave={() => {
                if (!drag.current?.moved) drag.current = null
              }}
              onClickCapture={(event) => {
                if (suppressClick.current && event.detail > 0) {
                  event.preventDefault()
                  event.stopPropagation()
                  suppressClick.current = false
                }
              }}
            >
              {lists.map((list) => {
                const bought = list.items.filter((item) => item.purchased).length
                const estimate = list.items.reduce(
                  (sum, item) => sum + item.quantity * item.price,
                  0,
                )
                const progress = list.items.length
                  ? Math.round((bought / list.items.length) * 100)
                  : 0
                const status = !list.items.length
                  ? 'Sem produtos'
                  : progress === 100
                    ? 'Concluída'
                    : 'Em andamento'

                return (
                  <li
                    key={list.id}
                    className={`flex min-w-0 flex-col gap-1 ${isCarousel ? 'w-[85%] shrink-0 snap-start select-none sm:w-[calc((100%-1rem)/2)]' : ''}`}
                  >
                    <button
                      className="list-card flex w-full flex-1 flex-col rounded-2xl border border-slate-200 p-5 text-left hover:border-sage-300 hover:bg-sage-50"
                      onClick={() => onOpenList(list.id)}
                      aria-label={`Abrir lista ${list.name}`}
                    >
                      <span className="mb-4 flex w-full flex-wrap items-center justify-between gap-3">
                        <span className="rounded-xl bg-slate-100 p-2 text-sage-700">
                          <Icon name="basket" />
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                          {status}
                        </span>
                      </span>
                      <span className="w-full break-words text-lg font-bold">{list.name}</span>
                      <span className="mt-2 text-xs text-slate-600">
                        {list.items.length} produtos · {bought} comprados
                      </span>
                      <span
                        className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <span
                          className="progress-fill block h-full rounded-full bg-sage-600"
                          style={{ width: `${progress}%` }}
                        />
                      </span>
                      <span className="mt-2 text-xs text-slate-600">{progress}% concluído</span>
                      <span className="mt-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                        <span className="font-bold">{currency.format(estimate)}</span>
                        <span className="flex items-center gap-2 text-xs font-semibold text-sage-800">
                          Abrir lista
                          <Icon name="arrow" className="size-4" />
                        </span>
                      </span>
                      {list.budget > 0 && estimate > list.budget && (
                        <span className="mt-3 text-xs text-amber-900">
                          Estimativa acima do orçamento
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteList(list.id)}
                      aria-label={`Excluir lista ${list.name}`}
                      className="inline-flex min-h-11 items-center justify-center gap-2 self-end rounded-xl px-3 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-800"
                    >
                      <Icon name="trash" className="size-4" />
                      Excluir lista
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <aside className="space-y-4" aria-label="Planejamento mensal">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <span className="inline-flex rounded-xl bg-sage-50 p-3 text-sage-700">
              <Icon name="list" />
            </span>
            <h2 className="mt-4 text-lg font-bold">O básico de todo mês</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Guarde os produtos que sempre fazem parte da sua rotina e use o modelo na próxima
              compra.
            </p>
            <p className="mt-4 text-xs font-medium text-slate-600">
              {templateCount} produtos na lista padrão mensal
            </p>
            <button className="primary-button mt-5 w-full" onClick={onOpenTemplate}>
              Organizar lista padrão
              <Icon name="arrow" className="size-4" />
            </button>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <Icon name="leaf" className="text-sage-700" />
            <h2 className="mt-3 font-bold">Antes de sair, confira a despensa.</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Planejar com o que você já tem ajuda a evitar compras repetidas e desperdício.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
