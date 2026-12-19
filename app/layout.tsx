import "./style.css";
export const metadata = {
  title: "Evolution Swim Academy — плавание в Астане",
  description:
    "Команда по плаванию под руководством Ильи Ельцова. Тренировки, расписание и запись в Астане.",
  icons: { icon: "/esa.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
