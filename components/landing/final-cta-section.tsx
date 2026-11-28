import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroPhoneMockup } from "@/components/landing/hero-phone-mockup";

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="final-cta-sky paper-grain border-t border-[var(--border)] pt-24 md:pt-32"
    >
      <Image
        src="/images/paper-desk.webp"
        alt=""
        fill
        loading="lazy"
        placeholder="blur"
        blurDataURL="data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAADQAQCdASoQAAkAA4BaJagCdACoOjcEAAD+64TF1xATIdf+KEDz1j5p2WT0aRNBbbUMDjR4tKtf5PDWXQ2DaHx+mdBpv5ZMwkYXyFoaAAA="
        sizes="100vw"
        className="pointer-events-none object-cover opacity-20"
      />
      <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col items-center px-4 text-center sm:px-6">
        <p className="eyebrow">Ready when you are</p>
        <h2
          id="final-cta-heading"
          className="mt-4 max-w-3xl font-heading text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.03] tracking-[-0.02em] text-[var(--ink)]"
        >
          Tomorrow morning, your first{" "}
          <em className="italic text-[var(--sprout)]">fresh round</em>.
        </h2>

        <div className="mt-8">
          <Link href="/login" className="btn-primary">
            Start free, no card
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Phone mockup peeking from bottom edge */}
        <div className="mt-14 h-[260px] overflow-hidden sm:h-[300px]">
          <HeroPhoneMockup />
        </div>
      </div>
    </section>
  );
}
