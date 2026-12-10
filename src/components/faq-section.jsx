import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { BlurAccordion } from "@/components/blur-accordion";
import { HOSTEL_FAQS } from "@/lib/hostel-data";

export function FaqSection({ faqs = HOSTEL_FAQS }) {
  const items = faqs.map((faq) => ({
    id: faq.id,
    title: faq.question,
    content: faq.answer,
  }));

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading
            as="h2"
            size="section"
            className="text-[#E5484D] dark:text-[#C084FC]"
          >
            Freq. Ask. Queries
          </Heading>
          <span className="font-mono text-[11px] font-medium tracking-[0.06em] uppercase text-[#57544D] dark:text-[#A1A1A1]">
            How It Works
          </span>
        </div>

        <div className="mt-6">
          <BlurAccordion
            items={items}
            className="w-full rounded-[16px] bg-[#F5F5F5] p-2 ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.08]"
          />
        </div>
      </Container>
    </section>
  );
}
