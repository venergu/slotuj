import type { CSSProperties } from "react";
import { SALON } from "@/data/salon";
import type { Reservation } from "@/features/booking/availability";
import { describeReservation } from "@/features/booking/reservation-text";

const BODY_FONT = "var(--font-figtree), Figtree, 'Segoe UI', sans-serif";
const DISPLAY_FONT = "var(--font-familjen), 'Familjen Grotesk', 'Trebuchet MS', sans-serif";

const button: CSSProperties = {
  display: "inline-block",
  padding: "0 24px",
  border: "1.5px solid #12302E",
  borderRadius: 8,
  fontWeight: 700,
  lineHeight: "49px",
  marginBottom: 8,
  textDecoration: "none",
};

type ConfirmationEmailProps = {
  reservation: Reservation;
  clientName: string;
  calendarUrl: string;
  manageUrl: string;
};

export function ConfirmationEmail({
  reservation,
  clientName,
  calendarUrl,
  manageUrl,
}: ConfirmationEmailProps) {
  const visit = describeReservation(reservation);
  const firstName = clientName.trim().split(/\s+/)[0];

  const details = [
    ["Usługa", visit.serviceWithTime],
    ["U kogo", visit.staff],
    ["Gdzie", `${SALON.street}, ${SALON.city}`],
    ["Zaliczka", `${visit.deposit} zł, zapłacona`],
    ["Na miejscu", `${visit.rest} zł`],
  ];

  return (
    <div style={{ color: "#14211F", fontFamily: BODY_FONT, fontSize: 16, lineHeight: 1.45 }}>
      <div style={{ background: "#12302E", padding: "32px 7.15% 0" }}>
        <div
          style={{
            background: "#FFC92E",
            borderRadius: "44px 44px 0 0",
            padding: "44px 6.7% 24px",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>{visit.day}</div>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(64px, 19vw, 108px)",
              fontWeight: 700,
              letterSpacing: "-0.05em",
              lineHeight: 0.95,
            }}
          >
            {visit.time}
          </div>
        </div>
      </div>

      <div style={{ background: "#FFFFFF", padding: "32px 7.15% 36px" }}>
        <h1
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            lineHeight: 1.05,
            margin: "0 0 22px",
          }}
        >
          {firstName}, okienko jest Twoje
        </h1>
        <table style={{ borderCollapse: "collapse", marginBottom: 14, width: "100%" }}>
          <tbody>
            {details.map(([label, value]) => (
              <tr key={label}>
                <th
                  scope="row"
                  style={{
                    color: "#51625F",
                    fontWeight: 400,
                    padding: "0 16px 8px 0",
                    textAlign: "left",
                    verticalAlign: "top",
                    width: "34.6%",
                  }}
                >
                  {label}
                </th>
                <td style={{ fontWeight: 600, padding: "0 0 8px" }}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <a
          href={calendarUrl}
          style={{ ...button, background: "#12302E", color: "#FFFFFF", marginRight: 12 }}
        >
          Dodaj do kalendarza
        </a>
        <a href={manageUrl} style={{ ...button, color: "#12302E" }}>
          Przełóż lub odwołaj
        </a>
        <p style={{ color: "#51625F", fontSize: 15, margin: "14px 0 0" }}>
          Zwrócimy całą zaliczkę, jeśli odwołasz do {visit.refundDeadline}.
        </p>
      </div>
    </div>
  );
}
