import { useCallback, useState, type SubmitEvent } from 'react'
import { auth, AuthError, type AuthUser } from '../services/auth'
import { Toast } from '../components/Toast'
import { validatePasswordChange } from '../services/passwordChange'

export function ProfileScreen({ user }: { user: AuthUser }) {
  const [pending, setPending] = useState(false)
  const [visible, setVisible] = useState({ currentPassword: false, password: false, confirmation: false })
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error'; action?: { href: string; label: string } }>({ message: '', variant: 'success' })
  const [confirmationError, setConfirmationError] = useState(false)
  const dismissToast = useCallback(() => setToast((current) => ({ ...current, message: '' })), [])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const password = String(data.get('password'))
    const currentPassword = String(data.get('currentPassword'))
    const validation = validatePasswordChange(currentPassword, password, String(data.get('confirmation')))

    dismissToast()
    setConfirmationError(false)

    if (validation) {
      setConfirmationError(validation.field === 'confirmation')
      setToast({ variant: 'error', message: validation.message })
      form.querySelector<HTMLInputElement>(`#profile-${validation.field}`)?.focus()

      return
    }

    setPending(true)

    try {
      await auth.changePassword(currentPassword, password)
      form.reset()
      setVisible({ currentPassword: false, password: false, confirmation: false })
      setToast({ variant: 'success', message: 'Senha alterada com sucesso. Os outros acessos à sua conta foram encerrados.' })
    } catch (error) {
      setToast({
        variant: 'error',
        message: error instanceof AuthError ? error.message : 'Não foi possível conectar ao servidor. Tente novamente.',
        action: error instanceof AuthError && error.status === 401 ? { href: '/login', label: 'Ir para o login' } : undefined,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="surface-panel p-5 sm:p-7">
        <p className="mb-3 text-xs font-bold tracking-widest text-brand-700">SUA CONTA</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Meu perfil</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Confira seus dados e mantenha sua senha atualizada.</p>
        <dl className="mt-6 grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Nome</dt><dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{user.name}</dd></div>
          <div><dt className="text-sm text-slate-500">E-mail</dt><dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{user.email}</dd></div>
        </dl>
      </section>
      <section className="surface-panel p-5 sm:p-7" aria-labelledby="change-password-title">
        <h2 id="change-password-title" className="text-xl font-bold">Alterar senha</h2>
        <p id="profile-password-help" className="mt-2 text-sm leading-6 text-slate-600">Use de 8 a 30 caracteres. Ao salvar, os outros acessos à sua conta serão encerrados. Você continuará conectado aqui.</p>
        <form noValidate onSubmit={submit} className="mt-6 space-y-5" aria-busy={pending}>
          <input type="hidden" name="username" autoComplete="username" value={user.email} />
          <fieldset disabled={pending} className="space-y-5 disabled:opacity-70">
            {([
              ['currentPassword', 'Senha atual', 'current-password', 1, 128],
              ['password', 'Nova senha', 'new-password', 8, 30],
              ['confirmation', 'Confirmar nova senha', 'new-password', 8, 30],
            ] as const).map(([name, label, autoComplete, minLength, maxLength]) => (
              <div key={name}>
                <label htmlFor={`profile-${name}`} className="block text-sm font-semibold">{label}</label>
                <div className="relative mt-2">
                  <input
                    id={`profile-${name}`}
                    name={name}
                    type={visible[name] ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    required
                    minLength={minLength}
                    maxLength={maxLength}
                    aria-invalid={name === 'confirmation' && Boolean(confirmationError)}
                    aria-describedby="profile-password-help"
                    onChange={name === 'confirmation' || name === 'password' ? () => setConfirmationError(false) : undefined}
                    className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-24 text-base"
                  />
                  <button
                    type="button"
                    aria-label={`${visible[name] ? 'Ocultar' : 'Mostrar'} ${label.toLocaleLowerCase('pt-BR')}`}
                    aria-pressed={visible[name]}
                    aria-controls={`profile-${name}`}
                    onClick={() => setVisible((current) => ({ ...current, [name]: !current[name] }))}
                    className="absolute inset-y-0 right-1 my-1 min-h-11 rounded-lg px-3 text-xs font-semibold text-brand-700"
                  >
                    {visible[name] ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>
            ))}
          </fieldset>
          <button disabled={pending} className="primary-button w-full justify-center disabled:cursor-wait disabled:opacity-60 sm:w-auto">{pending ? 'Salvando…' : 'Salvar nova senha'}</button>
        </form>
      </section>
      <Toast message={toast.message} variant={toast.variant} action={toast.action} onDismiss={dismissToast} />
    </div>
  )
}
