import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { BrandLink } from '../components/landing/BrandLink'
import { ListPreview } from '../components/landing/ListPreview'
import { PublicFooter } from '../components/landing/PublicFooter'

const benefits = [
  {
    icon: 'wallet',
    title: 'Total em tempo real',
    text: 'Cada produto marcado atualiza o valor do carrinho. Nada de susto no caixa.',
  },
  {
    icon: 'search',
    title: 'Consulte mesmo sem sinal',
    text: 'A última versão da sua lista fica salva no aparelho para você conferir no mercado.',
  },
  {
    icon: 'basket',
    title: 'Modelos reutilizáveis',
    text: 'Salve listas que você repete e comece a próxima sem anotar tudo de novo.',
  },
  {
    icon: 'list',
    title: 'De olho no orçamento',
    text: 'Defina um limite para a compra e veja quanto ainda pode gastar.',
  },
] as const

const listTypes = [
  {
    icon: 'basket',
    title: 'Mercado',
    text: 'Preços, marcas, orçamento e a ordem dos corredores. Veja o total enquanto compra.',
  },
  {
    icon: 'wallet',
    title: 'Compras',
    text: 'Farmácia, obra, presentes. Quantidade e preço por item, com orçamento para a lista.',
  },
  {
    icon: 'check',
    title: 'Checklist',
    text: 'Viagem, mudança, tarefas. Só nome, detalhe e categoria, e você marca o que ficou pronto.',
  },
] as const

const steps = [
  { title: 'Monte a lista', text: 'Anote produtos, quantidades e preços, organizados por categoria.' },
  { title: 'Marque no mercado', text: 'Toque em cada produto que entrou no carrinho e acompanhe o total.' },
  { title: 'Finalize e guarde', text: 'Encerre a compra e mantenha o histórico das listas anteriores.' },
]

export function LandingScreen() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <BrandLink />
        <Link to="/login" className="inline-flex min-h-11 items-center rounded-xl px-3 font-semibold text-primary hover:bg-primary-soft">
          Entrar
        </Link>
      </header>
      <main className="screen-enter flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 sm:px-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:pb-24">
          <div className="max-w-xl">
            <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-ink">
              Lista de compras com total em tempo real
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
              Saiba quanto vai gastar antes de chegar ao caixa
            </h1>
            <p className="mt-4 text-lg leading-8 text-muted">
              Monte sua lista, marque o que já está no carrinho e acompanhe o total enquanto compra. Para
              outras compras e tarefas, use listas de compras e checklists.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/login" state={{ register: true }} className="primary-button min-h-13 px-6 text-base">
                Criar conta grátis
                <Icon name="arrow" />
              </Link>
              <Link to="/login" className="secondary-button min-h-13 px-6 text-base">
                Já tenho conta
              </Link>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <ListPreview />
          </div>
        </section>

        <section aria-labelledby="benefits-title" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <h2 id="benefits-title" className="text-2xl font-extrabold sm:text-3xl">Feito para usar no mercado</h2>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {benefits.map((benefit) => (
                <li key={benefit.title}>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon name={benefit.icon} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{benefit.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{benefit.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="types-title" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 id="types-title" className="text-2xl font-extrabold sm:text-3xl">Comece pelo mercado, organize todo o resto</h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-3">
            {listTypes.map((type) => (
              <li key={type.title}>
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon name={type.icon} />
                </span>
                <h3 className="mt-4 text-lg font-bold">{type.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted">{type.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps-title" className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          <h2 id="steps-title" className="text-2xl font-extrabold sm:text-3xl">Como funciona</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navigation font-bold text-white tabular-nums">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex flex-col items-start gap-5 rounded-3xl bg-navigation p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <h2 className="text-2xl font-extrabold">Comece sua próxima lista agora</h2>
              <p className="mt-1 text-slate-300">Só precisa de nome, e-mail e senha.</p>
            </div>
            <Link
              to="/login"
              state={{ register: true }}
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-accent px-6 font-bold text-navigation hover:bg-amber-300 focus-visible:outline-accent"
            >
              Criar conta grátis
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
