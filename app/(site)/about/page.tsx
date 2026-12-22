import type { Metadata } from "next";
import Image from "next/image";
import { CeoSection } from "@/components/CeoSection";
import { CtaBand } from "@/components/CtaBand";
import { PageBanner } from "@/components/PageBanner";
import { Slider } from "@/components/Slider";
import { Testimonials } from "@/components/Testimonials";
import { getMedia, getMediaByIds, getSettings, lines, paragraphs, parseIds } from "@/lib/content";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Ethos Matrix Limited, a Nigerian turnkey real estate company built on diligence, integrity and excellence.",
};

export default async function AboutPage() {
  const s = await getSettings();
  const [banner, photos] = await Promise.all([
    getMedia(s.banner_about_id),
    getMediaByIds(parseIds(s.about_images)),
  ]);
  const values = lines(s.values).map((l) => l.split("|").map((x) => x.trim()));

  return (
    <>
      <PageBanner title="Who We Are" image={banner?.filename} crumbs={[{ label: "Home", href: "/" }, { label: "About us" }]} />

      <section className="bg-white py-12 sm:py-20">
        <div className="mx-auto grid max-w-[1140px] items-start gap-12 px-5 md:grid-cols-2">
          <div>
            <h2 className="border-l-2 border-orange pl-4 font-quicksand text-[26px] font-medium leading-snug text-[#1d1d27] sm:text-[30px]">{s.about_heading}</h2>
            <div className="mt-8 space-y-5 font-quicksand text-[15px] font-light leading-[1.8] tracking-[1px] text-[#666] [&>p:first-child]:text-black">
              {paragraphs(s.about_page_text).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
          {photos.length > 0 && (
            <Slider autoplay={4500} arrowClass="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.6)]">
              {photos.map((m) => (
                <div key={m.id} className="relative aspect-[4/3.4] w-full">
                  <Image src={`/media/${m.filename}`} alt={m.alt} fill sizes="(min-width:768px) 560px, 100vw" className="object-cover" />
                </div>
              ))}
            </Slider>
          )}
        </div>
      </section>

      <section className="bg-cream py-16 sm:py-24">
        <div className="mx-auto max-w-[1140px] px-5">
          <h2 className="text-center font-inter text-[40px] font-light leading-none tracking-[-.5px] text-[#754f38] sm:text-[66px]">Core Values</h2>
          <p className="mx-auto mt-5 max-w-[780px] text-center font-hind text-[15px] font-normal leading-[26px] text-[#727982]">{s.values_intro}</p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {values.map(([title, text], i) => (
              <div key={title} className="bg-white p-8 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/img/value-${(i % 3) + 1}.png`} alt="" width={48} height={48} className="mb-5 h-12 w-12" />
                <h3 className="font-inter text-[28px] font-thin leading-[32px] text-black">{title}</h3>
                <p className="mt-3 font-hind text-[15px] font-normal leading-[26px] text-[#727982]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CeoSection s={s} />
      <Testimonials />
      <CtaBand s={s} />
    </>
  );
}
