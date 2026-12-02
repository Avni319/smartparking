import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Sidebar from "../components/Sidebar";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "ParkSense | Smart Parking with Digital Image Processing",
  description: "Detect free and occupied parking slots from a camera, a photo upload or a phone snapshot using digital image processing.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <div className="shell">
          <Sidebar />
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
