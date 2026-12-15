import Link from "next/link";

type ProductCardProps = {
  title: string;
  price: string; // already formatted, for example "1,450 RON"
  category: string;
  condition: string;
  image?: string; // picture URL. Without it, a gray placeholder is shown.
  href?: string; // if given, the whole card is a link to this address
};

export default function ProductCard({ title, price, category, condition, image, href }: ProductCardProps) {
  const content = (
    <>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="flex aspect-[4/3] items-center justify-center rounded-xl bg-border/40 text-muted"
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="10" r="1.5" />
            <path d="M21 16l-5-5-8 8" />
          </svg>
        </div>
      )}
      <div className="px-1 pb-1 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="font-semibold">{title}</div>
          <div className="shrink-0 font-bold">{price}</div>
        </div>
        <div className="mt-0.5 text-xs text-muted">
          {category}, condition: {condition}
        </div>
      </div>
    </>
  );

  const base = "block rounded-2xl border border-border bg-surface p-3";

  if (href) {
    return (
      <Link
        href={href}
        className={
          base +
          " transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        }
      >
        {content}
      </Link>
    );
  }

  return <div className={base}>{content}</div>;
}
