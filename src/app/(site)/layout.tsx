import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileBar from "@/components/MobileBar";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {/* Room for the phone action bar, so it never covers the end of the page. */}
      <div className="h-20 md:hidden" aria-hidden="true" />
      <MobileBar />
    </>
  );
}
