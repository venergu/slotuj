import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import type { Appearance, StripeError } from "@stripe/stripe-js";
import { useImperativeHandle, useState, type Ref } from "react";
import type { CardForm } from "./pay-by-card";

const GROSZE_IN_ZLOTY = 100;
const NOT_LOADED = "Nie udało się wczytać pól karty. Odśwież stronę i spróbuj jeszcze raz.";
const NOT_PAID = "Nie udało się zapłacić. Sprawdź dane karty albo użyj innej.";

const APPEARANCE: Appearance = {
  variables: {
    colorPrimary: "#12302e",
    colorText: "#14211f",
    colorTextSecondary: "#51625f",
    colorDanger: "#9c2a12",
    borderRadius: "8px",
    fontFamily: "Figtree, 'Segoe UI', sans-serif",
    fontSizeBase: "16px",
    gridRowSpacing: "18px",
    gridColumnSpacing: "18px",
  },
  rules: {
    ".Input": { border: "1.5px solid #7d8e8b", boxShadow: "none", padding: "14px 16px" },
    ".Input:focus": { border: "1.5px solid #12302e", boxShadow: "0 0 0 3px #2f6bff" },
    ".Label": { fontSize: "16px", fontWeight: "600", marginBottom: "6px" },
  },
};

function describeError({ type, message }: StripeError): string {
  const isForClient = type === "card_error" || type === "validation_error";

  return (isForClient && message) || NOT_PAID;
}

type StripeFieldsProps = { stripeKey: string; deposit: number; ref: Ref<CardForm> };

export function StripeFields({ stripeKey, deposit, ref }: StripeFieldsProps) {
  const [stripe] = useState(() => loadStripe(stripeKey).catch(() => null));

  return (
    <fieldset className="flex flex-col gap-3.5 md:gap-[18px]">
      <legend className="sr-only text-[18px] font-bold md:not-sr-only md:mb-2.5">Karta</legend>
      <div className="rounded-lg bg-tint px-4 py-3 text-[15px]">
        Tryb testowy Stripe, nic nie zostanie pobrane. Wpisz kartę{" "}
        <span className="font-semibold whitespace-nowrap">4242 4242 4242 4242</span>, dowolną
        przyszłą datę i dowolny kod.
      </div>
      <Elements
        stripe={stripe}
        options={{
          mode: "payment",
          amount: deposit * GROSZE_IN_ZLOTY,
          currency: "pln",
          allowedPaymentMethodTypes: ["card"],
          locale: "pl",
          appearance: APPEARANCE,
        }}
      >
        <CardElement ref={ref} />
      </Elements>
    </fieldset>
  );
}

function CardElement({ ref }: { ref: Ref<CardForm> }) {
  const stripe = useStripe();
  const elements = useElements();
  const [failed, setFailed] = useState(false);

  useImperativeHandle(
    ref,
    (): CardForm => ({
      async check() {
        if (!stripe || !elements || failed) return NOT_LOADED;

        const { error } = await elements.submit();

        return error ? describeError(error) : null;
      },

      async confirm(clientSecret, { name, email }) {
        if (!stripe || !elements) return NOT_LOADED;

        const { error } = await stripe.confirmPayment({
          elements,
          clientSecret,
          redirect: "if_required",
          confirmParams: {
            return_url: window.location.href,
            payment_method_data: {
              billing_details: { name, email, address: { country: "PL" } },
            },
          },
        });

        return error ? describeError(error) : null;
      },
    }),
    [stripe, elements, failed],
  );

  return (
    <>
      {failed && <p className="font-semibold text-alarm-text">{NOT_LOADED}</p>}
      <PaymentElement
        options={{
          layout: { type: "tabs", defaultCollapsed: false },
          wallets: { applePay: "never", googlePay: "never", link: "never" },
          fields: {
            billingDetails: { name: "never", email: "never", address: { country: "never" } },
          },
          terms: { card: "never" },
        }}
        onLoadError={() => setFailed(true)}
      />
    </>
  );
}
