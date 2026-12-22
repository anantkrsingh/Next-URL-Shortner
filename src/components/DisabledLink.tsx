import Link from "next/link";

export default function DisabledLink() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="section-card relative z-10 max-w-lg rounded-[2rem] p-10 text-center">
        <h1 className="text-3xl font-bold text-white">This link is disabled</h1>
        <p className="mt-4 text-lg text-white/70">
          The owner has paused this short link. Check back later or contact whoever shared it.
        </p>
        <Link prefetch={false} href="/" className="glass-btn mt-6 inline-block px-5 py-2.5 font-semibold">
          Create a short link on Tinyur
        </Link>
      </div>
    </div>
  );
}
