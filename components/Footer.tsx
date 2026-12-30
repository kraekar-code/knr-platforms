import Image from "next/image";
import Link from "next/link";
import { kairenShowcase, products, site } from "@/lib/site";

const company = [
  { label: "Vision", href: "/#vision" },
  { label: "FAQ", href: "/#faq" },
  { label: "Privacy", href: "/privacy" },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/8 py-14">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-3" aria-label={`${site.name} home`}>
            <Image src="/logo.png" alt="" width={990} height={500} className="h-8 w-auto" />
            <span className="font-display text-base font-semibold text-white">
              KNR <span className="text-mist">Platforms</span>
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-mist">{site.description}</p>
          <p className="mt-6 font-display text-sm font-semibold text-gradient">{site.tagline}</p>
        </div>
        <div className="md:col-span-3 md:col-start-7">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">What we build</h3>
          <ul className="mt-4 space-y-2">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={p.id === "kairen" ? "/#kairen" : "/#products"} className="text-sm text-mist transition hover:text-white">
                  {p.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/#pulse" className="text-sm text-mist transition hover:text-white">
                Pulse
              </Link>
            </li>
            <li>
              <Link href="/#couac-street" className="text-sm text-mist transition hover:text-white">
                Couac Street
              </Link>
            </li>
            <li>
              <Link href="/#myloria" className="text-sm text-mist transition hover:text-white">
                MyLoria
              </Link>
            </li>
            <li>
              <Link href="/#services" className="text-sm text-mist transition hover:text-white">
                Custom apps
              </Link>
            </li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">Company</h3>
          <ul className="mt-4 space-y-2">
            {company.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-sm text-mist transition hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="#contact" className="text-sm text-mist transition hover:text-white">
                Contact
              </a>
            </li>
            <li>
              <a href={kairenShowcase.repository} className="text-sm text-mist transition hover:text-white">
                Kairen on GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-white/8 px-4 pt-6 text-xs text-mist sm:px-6">
        <p>
          © {new Date().getFullYear()} {site.legalName}. All rights reserved. {site.name} is a brand of {site.legalName}.
        </p>
      </div>
    </footer>
  );
}
