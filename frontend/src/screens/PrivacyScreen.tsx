import { BrandLink } from '../components/landing/BrandLink'
import { PublicFooter } from '../components/landing/PublicFooter'

// Fill in the bracketed fields before publishing. This text describes what the
// app does today; review it whenever data handling changes.
const sections = [
  {
    title: 'Quem é o responsável',
    body: [
      'O Lista Hub é mantido por [NOME DO RESPONSÁVEL OU EMPRESA], que decide como os dados descritos aqui são tratados.',
      'Para qualquer assunto sobre privacidade, escreva para [E-MAIL DE CONTATO].',
    ],
  },
  {
    title: 'Quais dados coletamos',
    body: [
      'Dados da conta: nome, e-mail e senha. A senha é guardada apenas como um resumo criptográfico (hash) e nunca em texto.',
      'Conteúdo que você cria: listas, produtos, quantidades, preços, marcas, categorias, orçamento e modelo mensal.',
      'Dados técnicos de segurança: para limitar tentativas de login, registramos por até 15 minutos um resumo do e-mail e do endereço IP usados, sem guardar o IP em si.',
      'Medição de acesso: usamos o Vercel Web Analytics para contar visitas às páginas de forma agregada, sem cookies de rastreamento. Retiramos parâmetros e fragmentos dos endereços antes do envio.',
    ],
  },
  {
    title: 'Para que usamos',
    body: [
      'Para criar e manter sua conta, guardar suas listas e mostrá-las nos seus aparelhos.',
      'Para enviar o e-mail de recuperação de senha quando você o solicita.',
      'Para proteger a conta contra acessos indevidos e entender, de forma agregada, quais páginas são usadas.',
      'Não vendemos seus dados e não os usamos para publicidade.',
    ],
  },
  {
    title: 'Cookies e armazenamento no aparelho',
    body: [
      'Usamos um único cookie essencial de sessão, que mantém você conectado. Ele não pode ser lido por scripts da página e não serve para rastreamento.',
      'Para você consultar a lista sem sinal, a última versão carregada fica salva no navegador do aparelho. Essa cópia é apagada quando você sai da conta.',
    ],
  },
  {
    title: 'Com quem compartilhamos',
    body: [
      'Os dados ficam em provedores de hospedagem, banco de dados e envio de e-mail contratados para operar o serviço, que os tratam apenas sob nossas instruções.',
      'Também podemos compartilhar dados quando a lei ou uma autoridade competente exigir.',
    ],
  },
  {
    title: 'Seus direitos',
    body: [
      'Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir confirmação e acesso aos seus dados, correção, portabilidade e exclusão da conta e do conteúdo.',
      'Para exercer esses direitos, escreva para [E-MAIL DE CONTATO]. Responderemos em até 15 dias.',
    ],
  },
  {
    title: 'Por quanto tempo guardamos',
    body: [
      'Mantemos os dados enquanto a conta existir. Ao excluir a conta, apagamos os dados pessoais e o conteúdo, exceto o que a lei nos obrigar a guardar.',
    ],
  },
]

export function PrivacyScreen() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center px-5 py-3 sm:px-8">
        <BrandLink />
      </header>
      <main className="screen-enter mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-6 sm:px-8">
        <h1 className="page-title">Política de Privacidade</h1>
        <p className="page-description">Última atualização: 10 de dezembro de 2026.</p>
        <p className="mt-6 leading-7">
          Esta página explica quais dados o Lista Hub trata, por que e como você pode controlá-los.
        </p>
        {sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-xl font-bold">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-7 text-muted">{paragraph}</p>
            ))}
          </section>
        ))}
      </main>
      <PublicFooter />
    </div>
  )
}
