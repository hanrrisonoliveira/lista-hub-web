import nodemailer from "nodemailer";
import type { Config } from "../config.mjs";

export interface RecoveryMailer {
  sendReset(to: string, url: string): Promise<void>;
  sendNotification(to: string): Promise<void>;
}

export function createRecoveryMailer(config: Config): RecoveryMailer | undefined {
  if (!config.smtp) return undefined;
  const smtp = config.smtp;
  const transport = nodemailer.createTransport({
    host: smtp.host, port: smtp.port, secure: smtp.secure,
    requireTLS: config.nodeEnv === "production" && !smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
    disableFileAccess: true, disableUrlAccess: true,
    logger: false, debug: false,
  });

  async function send(to: string, subject: string, text: string) {
    const result = await transport.sendMail({ from: smtp.from, to, subject, text });

    if (!result.accepted.length) throw new Error("SMTP não aceitou o destinatário.");
  }

  return {
    sendReset: (to, url) => send(to, "Redefina sua senha do ListaHub",
      `Recebemos uma solicitação para redefinir sua senha.\n\nAbra este link em até 15 minutos:\n${url}\n\nSe você não pediu a recuperação, ignore esta mensagem. Sua senha permanece a mesma.\n\nListaHub`),
    sendNotification: (to) => send(to, "Sua senha do ListaHub foi alterada",
      "Sua senha foi alterada e todas as sessões foram encerradas.\n\nSe você não fez essa alteração, acesse o ListaHub e solicite uma nova recuperação de senha.\n\nListaHub"),
  };
}
