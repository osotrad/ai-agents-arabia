import { Container, PageHeader } from "@/components/ui";
import { SeriesList } from "@/components/series-list";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "السلاسل",
  description: "سلاسل تعليمية عن بناء وكلاء الذكاء الاصطناعي وأتمتة سير العمل.",
};

export default function TopicsIndexPage() {
  return (
    <main>
      <PageHeader
        width="wide"
        title="السلاسل التعليمية"
        lede="اختر سلسلة وابدأ بالمقال الأول. كل خطوة تبني على ما تعلّمته في الخطوة السابقة."
      />
      <Container className="pb-10">
        <SeriesList />
      </Container>
    </main>
  );
}
