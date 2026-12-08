import Image from "next/image";
import Link from "next/link";

// Bare layout for login/signup: no navbar or footer, just the card.
export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main
      id="main-content"
      className="flex min-h-svh flex-col items-center justify-center bg-neutral-50 px-4 py-12"
    >
      <Link prefetch={false} href="/" className="mb-6 transition-opacity hover:opacity-80">
        <Image src="/icon.png" alt="TinyUR home" width={44} height={44} priority />
      </Link>
      {children}
    </main>
  );
}
