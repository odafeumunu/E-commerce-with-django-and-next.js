import "./globals.css";
import { Toaster } from "sonner";
import Header from "@/components/Header";
import { Poppins, Inter } from "next/font/google";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600", "700"] });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata = {
  title: "Preorder Store",
  description: "Mini preorder store",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={poppins.className}>
      <body className="min-h-screen">
        <div className="w-full px-6 py-5 mx-auto max-w-6xl mt-16">
          <Header />      
          {children}
          <Toaster position="top-right" />
        </div>
      </body>
    </html>
  );
}
