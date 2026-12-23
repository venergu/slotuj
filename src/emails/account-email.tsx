import { Card, EmailButton, EmailText, Heading, Paragraph, SmallPrint } from "./parts";

type AccountEmailProps = {
  heading: string;
  text: string;
  button: string;
  url: string;
  warning: string;
};

export function AccountEmail({ heading, text, button, url, warning }: AccountEmailProps) {
  return (
    <EmailText>
      <Card>
        <Heading>{heading}</Heading>
        <Paragraph>{text}</Paragraph>
        <EmailButton href={url}>{button}</EmailButton>
        <SmallPrint>{warning}</SmallPrint>
      </Card>
    </EmailText>
  );
}
