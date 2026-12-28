/**
 * Serviço opcional de envio de e-mail para recuperação de senha.
 * Caso SMTP_HOST não esteja configurado, registra apenas um aviso em dev
 * sem expor credenciais ou códigos em produção.
 */
export async function enviarEmailRecuperacaoSenha({ email, nome, codigo }) {
  const host = String(process.env.SMTP_HOST || '').trim();
  if (!host) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[Auth/SMTP ausente] Código de recuperação gerado para ${email}.`);
    }
    return { enviado: false, motivo: 'SMTP_NAO_CONFIGURADO' };
  }

  // Import dinâmico para que o backend continue funcionando mesmo se nodemailer não estiver instalado
  const nodemailer = await import('nodemailer');
  const transporter = nodemailer.default.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || ''
        }
      : undefined
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Código de recuperação de senha — Life Dashboard',
    text: [
      `Olá, ${nome || 'usuário'}.`,
      '',
      `Use o código abaixo para redefinir sua senha (válido por 15 minutos):`,
      '',
      `    ${codigo}`,
      '',
      'Se você não solicitou esta recuperação, ignore este e-mail com segurança.'
    ].join('\n')
  });

  return { enviado: true };
}