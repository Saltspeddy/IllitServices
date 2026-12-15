"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import PictureCarousel from "@/components/PictureCarousel";

type ProductCardProps = {
  title: string;
  price: string; // already formatted, for example "1,450 RON"
  category: string;
  condition: string;
  images?: string[]; // all the pictures, cover first. With more than one, arrows and dots appear.
  image?: string; // a single picture address (used if images is not given)
  href?: string; // if given, clicking the card opens this address
};

export default function ProductCard({ title, price, category, condition, images, image, href }: ProductCardProps) {
  const router = useRouter();

  // No pictures at all: the carousel shows the gray placeholder.
  const pictures = images ?? (image ? [image] : []);

  const text = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="font-semibold">{title}</div>
        <div className="shrink-0 font-bold">{price}</div>
      </div>
      <div className="mt-0.5 text-xs text-muted">
        {category}, condition: {condition}
      </div>
    </>
  );

  const base = "block rounded-2xl border border-border bg-surface p-3";

  if (href) {
    // Buttons (the arrows) cannot be inside a link, so the card is a plain box. The title and price
    // are the real link (it works with the keyboard, with a right click, with "open in new tab").
    // A click on the picture also opens the product, but a click on an arrow or a dot does not:
    // those only change the picture.
    return (
      <div
        className={
          base +
          " transition-colors hover:border-accent has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent"
        }
      >
        <div
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("button")) router.push(href);
          }}
          className="cursor-pointer"
        >
          <PictureCarousel pictures={pictures} alt={title} />
        </div>
        <div className="px-1 pb-1 pt-3">
          <Link href={href} className="block focus-visible:outline-none">
            {text}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={base}>
      <PictureCarousel pictures={pictures} alt={title} />
      <div className="px-1 pb-1 pt-3">{text}</div>
    </div>
  );
}
