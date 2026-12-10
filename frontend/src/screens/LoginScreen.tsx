import { useState, type SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { AuthError } from '../services/auth'
import { Link, useLocation } from 'react-router-dom'

interface LoginScreenProps {
  onSignIn: (email: string, password: string, name?: string) => Promise<void>
}

export function LoginScreen({ onSignIn }: LoginScreenProps) {
  const location = useLocation()
  const [register, setRegister] = useState(() => (location.state as { register?: unknown } | null)?.register === true)
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)

    setPending(true)
    setError('')

    try {
      await onSignIn(
        String(data.get('email')).trim(),
        String(data.get('password')),
        register ? String(data.get('name')).trim() : undefined,
      )
    } catch (error) {
      setError(
        error instanceof AuthError
          ? error.message
          : 'Não foi possível conectar ao servidor. Tente novamente.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="screen-enter grid min-h-dvh lg:grid-cols-2">
      <section
        className="relative hidden flex-col justify-between overflow-hidden bg-navigation p-12 text-white lg:flex xl:p-20"
        aria-label="Sobre o ListaHub"
      >
        <Link to="/" className="flex w-fit items-center gap-3 font-display text-2xl font-extrabold focus-visible:outline-accent">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary">
            <Icon name="basket" className="size-5" />
          </span>
          Lista<span className="-ml-3 text-accent">Hub</span>
        </Link>
        <div className="relative z-10 max-w-lg py-16">
          <h1 className="text-5xl font-extrabold leading-tight">
            Suas compras,
            <br />
            em ordem.
          </h1>
          <p className="mt-6 max-w-sm text-lg leading-8 text-slate-300">
            Um espaço para planejar suas listas e acompanhar cada compra com mais clareza.
          </p>
          <div className="mt-10 rounded-2xl border border-white/15 bg-white/5 p-6">
            <div className="flex items-center gap-3 font-semibold">
              <Icon name="list" />
              Tudo começa com uma boa lista
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Organize os produtos, escolha suas marcas e planeje o orçamento do próximo mercado.
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-300">Um pouco mais de organização no seu dia.</p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -right-40 size-[480px] rounded-full border-[80px] border-white/5"
        />
      </section>
      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-10 flex w-fit items-center gap-2 font-display text-xl font-extrabold lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-on-primary">
              <Icon name="basket" className="size-5" />
            </span>
            Lista<span className="-ml-2 text-primary">Hub</span>
          </Link>
          <h2 className="text-3xl font-extrabold">
            {register ? 'Crie sua conta' : 'Entrar no ListaHub'}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {register
              ? 'Comece a organizar suas compras com o ListaHub.'
              : 'Entre na sua conta para acessar o ListaHub.'}
          </p>
          <form
            autoComplete="on"
            key={String(register)}
            onSubmit={submit}
            className="mt-8 space-y-5"
            aria-busy={pending}
          >
            <fieldset disabled={pending} className="space-y-5 disabled:opacity-70">
              {register && (
                <label className="block text-sm font-semibold" htmlFor="auth-name">
                  Nome
                  <input
                    id="auth-name"
                    name="name"
                    required
                    maxLength={80}
                    autoComplete="off"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base"
                    placeholder="Como podemos chamar você?"
                  />
                </label>
              )}
              <label className="block text-sm font-semibold" htmlFor="auth-email">
                E-mail
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete={register ? 'email' : 'username'}
                  autoCapitalize="none"
                  spellCheck={false}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base"
                  placeholder="voce@exemplo.com"
                />
              </label>
              <div>
                <label htmlFor="auth-password" className="text-sm font-semibold">
                  Senha
                </label>
                <div className="relative mt-2">
                  <input
                    id="auth-password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    required
                    minLength={register ? 8 : 1}
                    maxLength={register ? 32 : 128}
                    autoComplete="off"
                    aria-describedby={register ? 'password-help' : undefined}
                    className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-24 text-base"
                  />
                  <button
                    type="button"
                    aria-pressed={visible}
                    onClick={() => setVisible(!visible)}
                    className="absolute inset-y-0 right-2 px-3 text-xs font-semibold text-brand-700"
                  >
                    {visible ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
                {register && (
                  <p id="password-help" className="mt-2 text-xs text-slate-500">
                    Use de 8 a 32 caracteres.
                  </p>
                )}
              </div>
            </fieldset>
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            <button
              disabled={pending}
              className="primary-button w-full justify-center disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? 'Aguarde…' : register ? 'Criar conta' : 'Entrar'}
              {!pending && <Icon name="arrow" />}
            </button>
          </form>
          {!register && (
            <Link to="/recuperar-senha" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline underline-offset-4">
              Esqueci minha senha
            </Link>
          )}
          <p className="mt-7 text-center text-sm text-slate-600">
            {register ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}{' '}
            <button
              disabled={pending}
              onClick={() => {
                setRegister(!register)
                setError('')
                setVisible(false)
              }}
              className="font-semibold text-brand-700 underline underline-offset-4"
            >
              {register ? 'Entrar' : 'Criar conta'}
            </button>
          </p>
          {register && (
            <p className="mt-4 text-center text-xs leading-5 text-muted">
              Ao criar a conta, você concorda com a{' '}
              <Link to="/privacidade" className="font-semibold text-primary underline underline-offset-4">Política de Privacidade</Link>.
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
