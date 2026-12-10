// =====================================================================
// Paiement en ligne (Tunisie) : Flouci et Konnect, + D17 en manuel.
// Chaque moyen s'active seulement si ses clés sont dans server/.env.
// Le paiement en main propre reste toujours disponible.
// =====================================================================

const FLOUCI_URL = 'https://developers.flouci.com/api/v2';
const konnectUrl = () => (process.env.KONNECT_API_URL || 'https://api.sandbox.konnect.network/api/v2').replace(/\/$/, '');

export function paymentMethods() {
  const m = [{ id: 'livraison', label: 'Paiement en main propre (à la remise)', icon: '🤝', online: false }];
  if (process.env.FLOUCI_PUBLIC_KEY && process.env.FLOUCI_PRIVATE_KEY)
    m.push({ id: 'flouci', label: 'Flouci (carte ou portefeuille)', icon: '💳', online: true });
  if (process.env.KONNECT_API_KEY && process.env.KONNECT_WALLET_ID)
    m.push({ id: 'konnect', label: 'Konnect (carte bancaire, e-DINAR)', icon: '💳', online: true });
  if (process.env.D17_PHONE)
    m.push({ id: 'd17', label: 'D17 (transfert vers notre numéro)', icon: '📱', online: false, info: `Envoie le montant par D17 au ${process.env.D17_PHONE} en indiquant ton numéro de commande. Nous confirmons dès réception.` });
  return m;
}

/** URL publique du serveur (pour les retours de paiement). */
export function baseUrl(req) {
  return (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

/** Crée le paiement chez le prestataire. Renvoie { ref, url }. */
export async function createPayment(method, order, req) {
  const base = baseUrl(req);
  const back = `${base}/api/payments/return?order=${order.id}&k=${order.public_key}`;
  const millimes = Math.round(order.total * 1000);

  if (method === 'flouci') {
    const res = await fetch(`${FLOUCI_URL}/generate_payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.FLOUCI_PUBLIC_KEY}:${process.env.FLOUCI_PRIVATE_KEY}`,
      },
      body: JSON.stringify({
        amount: String(millimes),
        success_link: back,
        fail_link: back,
        developer_tracking_id: `fiora-${order.id}`,
        webhook: `${base}/api/payments/flouci/webhook?order=${order.id}&k=${order.public_key}`,
        accept_card: true,
        session_timeout_secs: 1200,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!data?.result?.success || !data.result.link) throw new Error(data?.result?.message || 'Flouci a refusé la demande');
    return { ref: data.result.payment_id, url: data.result.link };
  }

  if (method === 'konnect') {
    const res = await fetch(`${konnectUrl()}/payments/init-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.KONNECT_API_KEY },
      body: JSON.stringify({
        receiverWalletId: process.env.KONNECT_WALLET_ID,
        token: 'TND',
        amount: millimes,
        type: 'immediate',
        description: `Commande FIORA n°${order.id}`,
        acceptedPaymentMethods: ['wallet', 'bank_card', 'e-DINAR'],
        lifespan: 30,
        orderId: `fiora-${order.id}`,
        firstName: order.customer_name,
        phoneNumber: order.phone,
        webhook: back, // Konnect redirige le client ici avec payment_ref
        successUrl: back,
        failUrl: back,
        theme: 'light',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.payUrl) throw new Error(data?.errors?.[0]?.message || data?.message || 'Konnect a refusé la demande');
    return { ref: data.paymentRef, url: data.payUrl };
  }

  throw new Error('Moyen de paiement inconnu');
}

/** Vérifie auprès du prestataire. Renvoie 'paye' | 'a_payer' | 'echec'. */
export async function verifyPayment(method, ref, expectedMillimes) {
  if (!ref) return 'a_payer';
  if (method === 'flouci') {
    const res = await fetch(`${FLOUCI_URL}/verify_payment/${encodeURIComponent(ref)}`, {
      headers: { Authorization: `Bearer ${process.env.FLOUCI_PUBLIC_KEY}:${process.env.FLOUCI_PRIVATE_KEY}` },
    });
    const data = await res.json().catch(() => ({}));
    const st = data?.result?.status;
    if (data?.success && st === 'SUCCESS') return Number(data.result.amount) >= expectedMillimes ? 'paye' : 'echec';
    if (['FAILURE', 'EXPIRED', 'SYSTEM_FAILURE'].includes(st)) return 'echec';
    return 'a_payer';
  }
  if (method === 'konnect') {
    const res = await fetch(`${konnectUrl()}/payments/${encodeURIComponent(ref)}`, {
      headers: { 'x-api-key': process.env.KONNECT_API_KEY },
    });
    const data = await res.json().catch(() => ({}));
    if (data?.payment?.status === 'completed') return Number(data.payment.amount) >= expectedMillimes ? 'paye' : 'echec';
    if (data?.payment?.expirationDate && new Date(data.payment.expirationDate) < new Date()) return 'echec';
    return 'a_payer';
  }
  return 'a_payer';
}
