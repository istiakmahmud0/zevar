/** Shapes shared by the bKash / Nagad gateway modules. */

export interface GatewayCheckoutRequest {
  orderNumber: string;
  /** whole BDT, no decimals */
  amount: number;
  customerPhone?: string | null;
  /** absolute URL bKash / Nagad return the customer to after paying */
  callbackUrl: string;
}

export interface GatewayCheckoutResult {
  provider: "bkash" | "nagad";
  paymentId: string;
  redirectUrl: string;
}
