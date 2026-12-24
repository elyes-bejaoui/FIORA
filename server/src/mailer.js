// =====================================================================
// Emails aux clients (commande prête…).
// Configuration dans server/.env (exemple avec Gmail) :
//   SMTP_HOST=smtp.gmail.com
//   SMTP_PORT=465
//   SMTP_USER=ton.adresse@gmail.com
//   SMTP_PASS=mot de passe d'application Google (16 lettres)
//   MAIL_FROM="FIORA <ton.adresse@gmail.com>"
// =====================================================================

let transporter = null;

export const mailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

async function getTransport() {
  if (transporter) return transporter;
  let nodemailer;
  try {
    nodemailer = (await import('nodemailer')).default;
  } catch {
    throw new Error('Module « nodemailer » manquant : lance « npm install » dans le dossier du projet');
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dt = (n) => `${Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DT`;

export async function sendMail({ to, subject, html, text }) {
  if (!mailConfigured()) throw new Error('Envoi d’email non configuré (SMTP_HOST, SMTP_USER, SMTP_PASS dans server/.env)');
  const t = await getTransport();
  await t.sendMail({ from: process.env.MAIL_FROM || `FIORA <${process.env.SMTP_USER}>`, to, subject, html, text });
}

/** Email « Ta commande est prête ». */
export function readyEmail(order, { link } = {}) {
  const items = JSON.parse(order.items);
  const first = (order.customer_name || '').split(' ')[0] || 'Bonjour';
  const lines = items
    .map((l) => `<tr><td style="padding:6px 0">${l.qty} × ${esc(l.plant)}${l.type === 'pack' ? '' : ` <span style="color:#6d746c">— ${esc(l.pot)}</span>`}</td><td style="padding:6px 0;text-align:right">${dt(l.price * l.qty)}</td></tr>`)
    .join('');
  const day = order.delivery_date ? new Date(`${order.delivery_date}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const when = day ? `Tu as demandé la livraison pour le ${day} : nous te contactons très vite pour confirmer.` : 'Elle sera livrée bientôt — nous te contactons très vite pour convenir du jour et de l’heure.';
  const html = `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Arial,Helvetica,sans-serif;color:#1d2a21">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1e7;padding:24px 0"><tr><td align="center">
    <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf8;border-radius:18px;overflow:hidden">
      <tr><td style="background:#1f3d2b;color:#f6f1e7;padding:22px 28px">
        <div style="font-family:Georgia,serif;font-size:26px;font-weight:bold;letter-spacing:2px">FIORA</div>
        <div style="font-size:13px;color:#c9d6c9">Plantes &amp; décoration · Carthage</div>
      </td></tr>
      <tr><td style="padding:28px">
        <h1 style="font-family:Georgia,serif;color:#1f3d2b;font-size:24px;margin:0 0 12px">🌿 ${esc(first)}, ta commande est prête !</h1>
        <p style="font-size:15px;line-height:1.6;margin:0 0 16px">Bonne nouvelle : ta commande <strong>n°${order.id}</strong> est prête. ${when}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #e6dfd1;border-bottom:1px solid #e6dfd1;margin:8px 0 12px">${lines}
          ${order.gift_wrap ? `<tr><td style="padding:6px 0">🎁 Emballage cadeau${order.gift_message ? ` — « ${esc(order.gift_message)} »` : ''}</td><td></td></tr>` : ''}
          <tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="padding:8px 0;text-align:right;font-weight:bold;color:#c2673f">${dt(order.total)}</td></tr>
        </table>
        ${link ? `<p style="text-align:center;margin:22px 0"><a href="${esc(link)}" style="background:#1f3d2b;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:bold;display:inline-block">Suivre ma commande</a></p>` : ''}
        <p style="font-size:14px;line-height:1.6;color:#6d746c;margin:0">Une question ? Réponds simplement à cet email ou écris-nous sur la page Facebook FIORA.</p>
        <p dir="rtl" style="font-size:14px;line-height:1.7;color:#6d746c;margin:16px 0 0;border-top:1px dashed #e6dfd1;padding-top:12px">طلبك رقم ${order.id} جاهز وسيتم توصيله قريباً. سنتصل بك للاتفاق على الموعد. 🌿</p>
      </td></tr>
      <tr><td style="background:#f1ebdd;padding:14px 28px;font-size:12px;color:#6d746c;text-align:center">FIORA — Green Carthage by Elyes · Carthage, Tunisie</td></tr>
    </table>
  </td></tr></table></body></html>`;
  const text =
    `${first}, ta commande FIORA n°${order.id} est prête !\n` +
    `${when}\n\n` +
    items.map((l) => `- ${l.qty} x ${l.plant}${l.type === 'pack' ? '' : ` (${l.pot})`} : ${dt(l.price * l.qty)}`).join('\n') +
    `\nTotal : ${dt(order.total)}\n` +
    (link ? `\nSuivre ma commande : ${link}\n` : '') +
    `\nطلبك رقم ${order.id} جاهز وسيتم توصيله قريباً.\n\nFIORA — Carthage`;
  return { subject: `🌿 Ta commande FIORA n°${order.id} est prête !`, html, text };
}
