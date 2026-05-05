'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import clsx from 'clsx';

const links = [
  { href: '/', label: 'Home' },
  { href: '/project', label: 'Project' },
  { href: '/try-app', label: 'Try App' },
  { href: '/book', label: 'Book a Session' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <nav
      className={clsx(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled ? 'bg-cream/95 backdrop-blur-md shadow-sm border-b border-green-100' : 'bg-transparent'
      )}
    >
      <div className="container-max px-4 sm:px-8 lg:px-16 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-full bg-fairway flex items-center justify-center text-cream font-display font-bold text-sm group-hover:bg-fairway-light transition-colors">
            A
          </div>
          <span className="font-display font-bold text-fairway text-lg hidden sm:block">Aneesh Dwarsala</span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden md:flex items-center gap-1">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={clsx(
                  'px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
                  pathname === href
                    ? 'bg-fairway text-cream'
                    : 'text-fairway/70 hover:text-fairway hover:bg-green-100'
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <Link href="/book" className="hidden md:block btn-primary text-xs py-2 px-5">
          Book Now
        </Link>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-green-100 transition-colors"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-cream/98 backdrop-blur-md border-b border-green-100 px-4 pb-6">
          <ul className="space-y-1 pt-2">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={clsx(
                    'block px-4 py-3 rounded-xl text-sm font-medium transition-all',
                    pathname === href ? 'bg-fairway text-cream' : 'text-fairway hover:bg-green-100'
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}
