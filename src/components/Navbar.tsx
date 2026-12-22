"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useRef, useEffect } from "react";
import AuthNav from "@/components/AuthNav";
import { useAuthStore } from "@/store/useAuthStore";

export default function Navbar() {
  const user = useAuthStore((s) => s.user);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isResourcesOpen, setIsResourcesOpen] = useState(false);
  const [isMobileResourcesOpen, setIsMobileResourcesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
    setIsMobileResourcesOpen(false);
  };

  const toggleMobileResources = () => {
    setIsMobileResourcesOpen(!isMobileResourcesOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsResourcesOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsResourcesOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <>
      <nav className="glass-nav fixed top-0 right-0 left-0 z-50 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          {/* Left: logo + links */}
          <div className="flex items-center gap-8">
            <Link prefetch={false} href="/" className="shrink-0 hover:opacity-80 transition-opacity" onClick={closeMenu}>
              <Image src="/icon.png" alt="TinyUR home" width={36} height={36} priority />
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {!user && <NavLink href="/pricing">Pricing</NavLink>}
              <NavLink href="/api-docs">API Docs</NavLink>

              {/* Resources Dropdown */}
              <div
                className="relative"
                ref={dropdownRef}
                onMouseEnter={() => setIsResourcesOpen(true)}
                onMouseLeave={() => setIsResourcesOpen(false)}
              >
                <button
                  type="button"
                  // Mouse already opens on hover; detail === 0 means Enter/Space.
                  onClick={(e) => e.detail === 0 && setIsResourcesOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={isResourcesOpen}
                  className={`${navLinkClass} flex items-center gap-1`}
                >
                  Resources
                  <svg
                    className={`w-4 h-4 transition-transform duration-300 ${isResourcesOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <div
                  className={`absolute top-full left-0 pt-2 transition-all duration-300 ${
                    isResourcesOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                  }`}
                >
                  <div className="w-48 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1 shadow-lg">
                    <Link prefetch={false} href="/text-to-qr" className="block rounded-xl px-4 py-2.5 text-sm text-neutral-900 hover:bg-neutral-100 transition-colors">
                      Text to QR
                    </Link>
                    <Link prefetch={false} href="/blogs" className="block rounded-xl px-4 py-2.5 text-sm text-neutral-900 hover:bg-neutral-100 transition-colors">
                      Blogs
                    </Link>
                    <Link prefetch={false} href="/about-us" className="block rounded-xl px-4 py-2.5 text-sm text-neutral-900 hover:bg-neutral-100 transition-colors">
                      About Us
                    </Link>
                  </div>
                </div>
              </div>

              <NavLink href="/unshorten">Unshorten</NavLink>
              <NavLink href="/click-counter">Click Counter</NavLink>
              <NavLink href="/contact">Contact</NavLink>
            </div>
          </div>

          {/* Right: actions */}
          <div className="hidden lg:flex items-center gap-3">
            <AuthNav />
          </div>

          {/* Hamburger Menu Button */}
          <button
            onClick={toggleMenu}
            className="lg:hidden text-neutral-900 p-3 z-50"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
          >
            <div className="w-6 h-5 flex flex-col justify-between">
              <span className={`block h-0.5 w-full bg-neutral-900 transition-all duration-300 ${isMenuOpen ? 'rotate-45 translate-y-2' : ''}`}></span>
              <span className={`block h-0.5 w-full bg-neutral-900 transition-all duration-300 ${isMenuOpen ? 'opacity-0' : ''}`}></span>
              <span className={`block h-0.5 w-full bg-neutral-900 transition-all duration-300 ${isMenuOpen ? '-rotate-45 -translate-y-2' : ''}`}></span>
            </div>
          </button>
        </div>
      </nav>

      {/* Full-Screen Mobile Menu */}
      <div className={`fixed inset-0 z-40 overflow-y-auto bg-white/95 backdrop-blur-sm transition-all duration-500 ease-in-out ${isMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
        <div className={`flex flex-col items-center justify-center min-h-full gap-5 px-4 pt-24 pb-10 sm:gap-8 transition-all duration-700 ${isMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          {!user && (
            <Link prefetch={false}
              href="/pricing"
              onClick={closeMenu}
              className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors"
            >
              Pricing
            </Link>
          )}
          <Link prefetch={false}
            href="/api-docs"
            onClick={closeMenu}
            className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors"
          >
            API Docs
          </Link>

          {/* Mobile Resources Dropdown */}
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={toggleMobileResources}
              aria-expanded={isMobileResourcesOpen}
              className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors flex items-center gap-2"
            >
              Resources
              <svg 
                className={`w-8 h-8 transition-transform duration-300 ${isMobileResourcesOpen ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            <div className={`flex flex-col items-center gap-4 overflow-hidden transition-all duration-300 ${isMobileResourcesOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
              <Link prefetch={false}
                href="/text-to-qr"
                onClick={closeMenu}
                tabIndex={isMobileResourcesOpen ? 0 : -1}
                className="text-neutral-900 text-3xl font-semibold hover:text-[#2c5ff6] transition-colors"
              >
                Text to QR
              </Link>
              <Link prefetch={false}
                href="/blogs"
                onClick={closeMenu}
                className="text-neutral-900 text-3xl font-semibold hover:text-[#2c5ff6] transition-colors"
              >
                Blogs
              </Link>
              <Link prefetch={false}
                href="/about-us"
                onClick={closeMenu}
                className="text-neutral-900 text-3xl font-semibold hover:text-[#2c5ff6] transition-colors"
              >
                About Us
              </Link>
            </div>
          </div>
          
          <Link prefetch={false}
            href="/unshorten"
            onClick={closeMenu}
            className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors"
          >
            Unshorten
          </Link>
          <Link prefetch={false}
            href="/click-counter"
            onClick={closeMenu}
            className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors"
          >
            Click Counter
          </Link>
          <Link prefetch={false}
            href="/contact"
            onClick={closeMenu}
            className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6] transition-colors"
          >
            Contact
          </Link>
          <AuthNav variant="mobile" onNavigate={closeMenu} />
        </div>
      </div>
    </>
  );
}

const navLinkClass =
  "rounded-full px-3 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link prefetch={false} href={href} className={navLinkClass}>
      {children}
    </Link>
  );
}
