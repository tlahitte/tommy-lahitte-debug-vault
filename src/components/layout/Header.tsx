import Link from 'next/link'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-[20px] backdrop-saturate-[180%]">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-8">
        <div className="flex flex-col items-center justify-between pt-3 pb-1 gap-1 sm:flex-row sm:py-0 sm:h-14 sm:gap-2">
          <Link
            href="/"
            className="text-sm font-semibold text-white/90 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 shrink-0"
          >
            Tommy Lahitte
          </Link>
          <nav className="flex w-full justify-between sm:justify-start sm:w-auto items-center gap-1 sm:gap-4 md:gap-6" aria-label="Main navigation">
            {[
              { href: '/portfolio/', label: 'Portfolio' },
              { href: '/photography/', label: 'Photography' },
              { href: '/about/', label: 'About' },
              { href: '/blog/', label: 'Journal' },
              { href: '/tips/', label: 'Unreal Tips' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="relative text-xs sm:text-sm font-medium text-white/70 hover:text-white transition-colors duration-250 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 whitespace-nowrap py-2 after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-white after:transition-all after:duration-250 after:ease-out hover:after:w-full"
              >
                {label}
              </Link>
            ))}
            <a
              href="https://uk.linkedin.com/in/tlahitte"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white hover:opacity-85 transition-opacity duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Get in touch
            </a>
          </nav>
        </div>
      </div>
    </header>
  )
}
