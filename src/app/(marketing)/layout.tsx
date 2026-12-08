import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="relative z-10 flex-grow">
        {children}
      </main>
      <Footer />
    </div>
  );
}
