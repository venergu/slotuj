import type { CSSProperties, ReactNode } from "react";

const BODY_FONT = "Figtree, 'Segoe UI', Helvetica, Arial, sans-serif";
const DISPLAY_FONT = "'Familjen Grotesk', 'Trebuchet MS', Arial, sans-serif";

const button: CSSProperties = {
  border: "1.5px solid #12302E",
  borderRadius: 8,
  display: "inline-block",
  fontWeight: 700,
  lineHeight: "49px",
  marginBottom: 8,
  marginRight: 12,
  padding: "0 24px",
  textDecoration: "none",
};

type Wrapped = { children: ReactNode };

export function EmailDocument({ title, children }: Wrapped & { title: string }) {
  return (
    <html lang="pl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <title>{title}</title>
      </head>
      <body style={{ background: "#EEF2F1", margin: 0, padding: "24px 0" }}>
        <div style={{ margin: "0 auto", maxWidth: 560 }}>{children}</div>
      </body>
    </html>
  );
}

export function EmailText({ children }: Wrapped) {
  return (
    <div style={{ color: "#14211F", fontFamily: BODY_FONT, fontSize: 16, lineHeight: 1.45 }}>
      {children}
    </div>
  );
}

export function LitWindow({ day, time, dark = false }: { day: string; time: string; dark?: boolean }) {
  return (
    <div style={{ background: "#12302E", padding: "32px 7.15% 0" }}>
      <div
        style={{
          background: dark ? "#25413F" : "#FFC92E",
          borderRadius: "44px 44px 0 0",
          color: dark ? "#FFFFFF" : "#14211F",
          padding: "44px 6.7% 24px",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>{day}</div>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 88,
            fontWeight: 700,
            letterSpacing: "-0.05em",
            lineHeight: 0.95,
            textDecoration: dark ? "line-through" : "none",
          }}
        >
          {time}
        </div>
      </div>
    </div>
  );
}

export function Card({ children }: Wrapped) {
  return <div style={{ background: "#FFFFFF", padding: "32px 7.15% 36px" }}>{children}</div>;
}

export function Heading({ children }: Wrapped) {
  return (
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
      {children}
    </h1>
  );
}

export function Details({ rows }: { rows: readonly (readonly [label: string, value: string])[] }) {
  return (
    <table style={{ borderCollapse: "collapse", marginBottom: 14, width: "100%" }}>
      <tbody>
        {rows.map(([label, value]) => (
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
  );
}

type ButtonProps = Wrapped & { href: string; outline?: boolean };

export function EmailButton({ href, outline = false, children }: ButtonProps) {
  const colors = outline ? { color: "#12302E" } : { background: "#12302E", color: "#FFFFFF" };

  return (
    <a href={href} style={{ ...button, ...colors }}>
      {children}
    </a>
  );
}

export function Paragraph({ children }: Wrapped) {
  return <p style={{ margin: "0 0 18px" }}>{children}</p>;
}

export function SmallPrint({ children }: Wrapped) {
  return <p style={{ color: "#51625F", fontSize: 15, margin: "14px 0 0" }}>{children}</p>;
}
