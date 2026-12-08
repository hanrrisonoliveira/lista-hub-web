import { useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { passwordRecovery, RecoveryError } from '../services/passwordRecovery'
import type { RecoveryRoute } from '../services/passwordRecovery'

interface PasswordRecoveryScreenProps {
  route: RecoveryRoute
  onBack: () => void
}

export function PasswordRecoveryScreen({ route, onBack }: PasswordRecoveryScreenProps) {
  const screen = useRef<HTMLElement>(null)
  const returning = useRef(false)
  const locked = useRef(false)
  const confirmation = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [invalid, setInvalid] = useState(route.kind === 'reset' && !route.token)
  const [visible, setVisible] = useState(false)
  const [mismatch, setMismatch] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const isReset = route.kind === 'reset'

  async function backToLogin() {
    if (returning.current) return
    returning.current = true
    setLeaving(true)

    if (screen.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const animation = screen.current.animate(
        [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(8px)' }],
        { duration: 180, easing: 'ease-in', fill: 'forwards' },
      )

      try {
        await animation.finished
      } catch {
        // A cancelled animation should not prevent navigation.
      }
    }

    onBack()
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current) return
    const form = event.currentTarget
    const data = new FormData(form)
    const password = String(data.get('password') ?? '')

    setError('')
    setMismatch(false)

    if (isReset && password !== String(data.get('confirmation'))) {
      setError('As senhas precisam ser iguais.')
      setMismatch(true)
      confirmation.current?.focus()

      return
    }

    locked.current = true
    setPending(true)

    try {
      if (isReset && route.token) await passwordRecovery.reset(route.token, password)
      else if (!isReset) await passwordRecovery.request(String(data.get('email')))
      else return
      form.reset()
      setSuccess(true)
    } catch (failure) {
      setError(failure instanceof RecoveryError ? failure.message : 'Não foi possível conectar. Tente novamente.')
      if (failure instanceof RecoveryError && failure.code === 'INVALID_RESET_TOKEN') setInvalid(true)
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  return (
    <main ref={screen} inert={leaving} className="screen-enter flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
      <section className="surface-panel w-full max-w-md p-6 sm:p-8" aria-labelledby="recovery-title">
        <div className="mb-8 flex items-center gap-3 text-xl font-extrabold">
          <span className="rounded-xl bg-brand-700 p-3 text-white"><Icon name="basket" /></span>
          ListaHub.
        </div>
        <h1 id="recovery-title" className="text-2xl font-bold tracking-tight">
          {success ? isReset ? 'Senha redefinida' : 'Confira seu e-mail' : invalid ? 'Link inválido ou expirado' : isReset ? 'Crie uma nova senha' : 'Recupere sua senha'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600" role={success ? 'status' : undefined}>
          {success
            ? isReset
              ? 'Sua senha foi alterada e as sessões anteriores foram encerradas. Entre novamente com a nova senha.'
              : 'Se esse e-mail estiver cadastrado, enviaremos um link de recuperação. Confira também a pasta de spam. O link vale por 15 minutos.'
            : invalid
              ? 'Este link não pode ser utilizado. Solicite uma nova recuperação para continuar.'
              : isReset
                ? 'Escolha uma senha com pelo menos 8 caracteres e confirme abaixo.'
                : 'Informe o e-mail da sua conta para receber um link de redefinição.'}
        </p>
        {!success && !invalid && (
          <form className="mt-6 space-y-5" autoComplete="off" onSubmit={submit} aria-busy={pending}>
            <fieldset disabled={pending} className="min-w-0 space-y-4">
              {isReset ? (
                <>
                  <label className="block text-sm font-semibold">
                    Nova senha
                    <input className="field mt-2" name="password" type={visible ? 'text' : 'password'}
                      autoComplete="off" minLength={8} maxLength={64} required />
                  </label>
                  <label className="block text-sm font-semibold">
                    Confirme a nova senha
                    <input ref={confirmation} className="field mt-2" name="confirmation"
                      type={visible ? 'text' : 'password'} autoComplete="off" minLength={8} maxLength={64}
                      aria-invalid={mismatch} aria-describedby={mismatch ? 'recovery-error' : undefined} required />
                  </label>
                  <button type="button" className="min-h-11 text-sm font-semibold text-brand-700"
                    aria-pressed={visible} onClick={() => setVisible(!visible)}>
                    {visible ? 'Ocultar senhas' : 'Mostrar senhas'}
                  </button>
                </>
              ) : (
                <label className="block text-sm font-semibold">
                  E-mail
                  <input className="field mt-2" name="email" type="email" autoComplete="off"
                    autoCapitalize="none" spellCheck={false} maxLength={254} placeholder="voce@exemplo.com" required />
                </label>
              )}
              <button className="primary-button w-full" type="submit">
                {pending ? 'Aguarde…' : isReset ? 'Salvar nova senha' : 'Enviar link de recuperação'}
              </button>
            </fieldset>
          </form>
        )}
        {error && !invalid && <p id="recovery-error" role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {(invalid || (success && !isReset)) && (
          <a href="#/recuperar-senha" className="secondary-button mt-6 w-full" onClick={() => {
            setSuccess(false)
            setError('')
          }}>Solicitar outro link</a>
        )}
        <button type="button" disabled={pending || leaving} className={`${success && isReset ? 'primary-button' : 'secondary-button'} mt-4 w-full`} onClick={() => void backToLogin()}>
          <Icon name="arrow" className="rotate-180" />
          Voltar ao login
        </button>
      </section>
    </main>
  )
}
