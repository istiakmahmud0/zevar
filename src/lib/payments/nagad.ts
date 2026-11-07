/**
 * Nagad Integration (Deep Link / Checkout) gateway integration.
 *
 * Official documentation: https://developer.nagad.com.bd (Integration API v0.9)
 *   Sandbox base URL: https://cms-sandbox.nagad.com:30301
 *   Live base URL:    https://api.mynagad.com
 *
 * Required environment variables (see .env.example):
 *   NAGAD_MERCHANT_ID, NAGAD_PRIVATE_KEY, NAGAD_PUBLIC_KEY
 * Optional: NAGAD_BASE_URL (defaults to the sandbox base above).
 *
 * While credentials are absent the storefront uses the manual flow
 * (customer sends money to the merchant number and submits a TrxID), so this
 * module is only invoked for accounts configured for the gateway flow.
 */

import type { GatewayCheckoutRequest, GatewayCheckoutResult } from "./types";

export function isNagadConfigured(): boolean {
  return Boolean(
    process.env.NAGAD_MERCHANT_ID &&
      process.env.NAGAD_PRIVATE_KEY &&
      process.env.NAGAD_PUBLIC_KEY
  );
}

const NAGAD_BASE_URL = process.env.NAGAD_BASE_URL ?? "https://cms-sandbox.nagad.com:30301";

/**
 * Start a Nagad checkout for an order and return the redirect URL.
 *
 * Official flow (documented API call sites):
 *
 * 0) Build the signed "Sensitive Data" blob (RSA):
 *      sensitive = {
 *        merchantId: NAGAD_MERCHANT_ID,
 *        datetime:   new Date().toISOString(),   // ISO-8601 with milliseconds
 *        orderId:    order.orderNumber,           // must be unique, max 30 chars
 *        challenge:  randomUUID(),                // replay guard
 *      }
 *      // sign with the merchant PRIVATE key (RSA/SHA1 per Nagad docs), then
 *      // encrypt/transport the signature using Nagad's PUBLIC key:
 *      const signed   = crypto.sign("sha1", Buffer.from(JSON.stringify(sensitive)), privateKeyPem);
 *      const encKey   = crypto.publicEncrypt(nagadPublicPem, Buffer.from(signed));
 *      // the docs call for base64-embedding the signature alongside the blob —
 *      // see https://developer.nagad.com.bd for the exact envelope format.
 *
 * 1) Initialize — POST {base}/api/dfs/check-out/initialize/{merchantId}/{paymentRef}
 *      body: { accountNumber: NAGAD_MERCHANT_ID, dateTime, sensitiveData, signature }
 *      → { sensitiveData, signature, challenge }  (decrypt challenge with the
 *        merchant private key; it authorizes the complete call)
 *
 *    const initRes = await fetch(
 *      `${NAGAD_BASE_URL}/api/dfs/check-out/initialize/${process.env.NAGAD_MERCHANT_ID}/${paymentRef}`,
 *      { method: "POST", headers: { "Content-Type": "application/json" }, body: initPayload }
 *    );
 *    const init = await initRes.json();
 *
 * 2) Complete — POST {base}/api/dfs/check-out/complete/{paymentRef}
 *      body: {
 *        accountNumber: order.customerPhone,
 *        dateTime: ISO-8601,
 *        sensitiveData: { merchantId, orderId, amount: String(order.amount),
 *                         currencyCode: "BDT", challenge: decryptedChallenge },
 *        signature: re-signed with the merchant private key,
 *      }
 *      → { callbackURL }  — redirect the customer there to authorize payment;
 *        the final status (with issuerTransactionId / trxID) arrives on the
 *        return URL and must be verified before marking the order paid.
 *
 *    const completeRes = await fetch(
 *      `${NAGAD_BASE_URL}/api/dfs/check-out/complete/${paymentRef}`,
 *      { method: "POST", headers: { "Content-Type": "application/json" }, body: completePayload }
 *    );
 *    const { callbackURL } = await completeRes.json();
 *    return { provider: "nagad", paymentId: paymentRef, redirectUrl: callbackURL };
 *
 * The complete/verify step belongs to a callback route owned by the gateway
 * work stream; until that lands this function stays a safe stub that never
 * moves money or claims a successful charge.
 */
export async function createNagadCheckout(
  order: GatewayCheckoutRequest
): Promise<GatewayCheckoutResult> {
  if (!isNagadConfigured()) {
    throw new Error("PAYMENT_NOT_CONFIGURED");
  }

  // Guard against partial configuration and keep the storefront on the manual
  // flow until the full initiate → complete pipeline is wired up above.
  void order;
  void NAGAD_BASE_URL;
  throw new Error("PAYMENT_GATEWAY_NOT_IMPLEMENTED");
}
