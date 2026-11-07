/**
 * bKash Tokenized Checkout gateway integration.
 *
 * Official documentation: https://developer.bka.sh (Tokenized Checkout)
 *   Sandbox base URL: https://tokenized.sandbox.bka.sh/v1.2.0-beta
 *   Live base URL:    https://tokenized.pay.bka.sh/v1.2.0-beta
 *
 * Required environment variables (see .env.example):
 *   BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD
 * Optional: BKASH_BASE_URL (defaults to the sandbox base above).
 *
 * While credentials are absent the storefront uses the manual flow
 * (customer sends money to the merchant number and submits a TrxID), so this
 * module is only invoked for accounts configured for the gateway flow.
 */

import type { GatewayCheckoutRequest, GatewayCheckoutResult } from "./types";

export function isBkashConfigured(): boolean {
  return Boolean(
    process.env.BKASH_APP_KEY &&
      process.env.BKASH_APP_SECRET &&
      process.env.BKASH_USERNAME &&
      process.env.BKASH_PASSWORD
  );
}

const BKASH_BASE_URL =
  process.env.BKASH_BASE_URL ?? "https://tokenized.sandbox.bka.sh/v1.2.0-beta";

/**
 * Start a bKash tokenized checkout for an order and return the redirect URL.
 *
 * Official flow (documented API call sites):
 *
 * 1) Grant token — POST {base}/tokenized/checkout/token/grant
 *      headers: { username, password, "Content-Type": "application/json" }
 *      body:    { app_key: BKASH_APP_KEY, app_secret: BKASH_APP_SECRET }
 *      → { id_token }  (cache and reuse until expiry per bKash guidance)
 *
 *    const tokenRes = await fetch(`${BKASH_BASE_URL}/tokenized/checkout/token/grant`, {
 *      method: "POST",
 *      headers: {
 *        username: process.env.BKASH_USERNAME!,
 *        password: process.env.BKASH_PASSWORD!,
 *        "Content-Type": "application/json",
 *      },
 *      body: JSON.stringify({
 *        app_key: process.env.BKASH_APP_KEY,
 *        app_secret: process.env.BKASH_APP_SECRET,
 *      }),
 *    });
 *    const { id_token: idToken } = await tokenRes.json();
 *
 * 2) Create payment — POST {base}/tokenized/checkout/create
 *      headers: { Authorization: `Bearer ${idToken}`, "X-APP-KEY": BKASH_APP_KEY }
 *      body:    {
 *                 mode: "0011",                        // payer + merchant both pay no fee
 *                 payerReference: order.customerPhone,  // customer wallet hint
 *                 callbackURL: order.callbackUrl,       // must be whitelisted with bKash
 *                 amount: String(order.amount),         // whole BDT, e.g. "12500"
 *                 currency: "BDT",
 *                 intent: "SALE",
 *                 merchantInvoiceNumber: order.orderNumber,
 *               }
 *      → { paymentID, bkashURL }
 *
 *    const createRes = await fetch(`${BKASH_BASE_URL}/tokenized/checkout/create`, {
 *      method: "POST",
 *      headers: {
 *        Authorization: `Bearer ${idToken}`,
 *        "X-APP-KEY": process.env.BKASH_APP_KEY!,
 *        "Content-Type": "application/json",
 *      },
 *      body: JSON.stringify(payload),
 *    });
 *    const { paymentID, bkashURL } = await createRes.json();
 *    return { provider: "bkash", paymentId: paymentID, redirectUrl: bkashURL };
 *
 * 3) Redirect the customer to bkashURL. When they return with
 *    `status=success` on the callback URL, execute and confirm:
 *
 *    POST {base}/tokenized/checkout/execute
 *      headers: { Authorization: `Bearer ${idToken}`, "X-APP-KEY": ... }
 *      body:    { paymentID }
 *      → { trxID, transactionStatus: "Completed" }
 *
 *    (If execute returns "Initiated"/ambiguous, query
 *    POST {base}/tokenized/checkout/payment/status { paymentID } before
 *    marking the order paid.)
 *
 * The execute step belongs to a callback route owned by the gateway work
 * stream; until that lands this function stays a safe stub that never moves
 * money or claims a successful charge.
 */
export async function createBkashCheckout(
  order: GatewayCheckoutRequest
): Promise<GatewayCheckoutResult> {
  if (!isBkashConfigured()) {
    throw new Error("PAYMENT_NOT_CONFIGURED");
  }

  // Guard against partial configuration and keep the storefront on the manual
  // flow until the full token → create → execute pipeline is wired up above.
  void order;
  void BKASH_BASE_URL;
  throw new Error("PAYMENT_GATEWAY_NOT_IMPLEMENTED");
}
