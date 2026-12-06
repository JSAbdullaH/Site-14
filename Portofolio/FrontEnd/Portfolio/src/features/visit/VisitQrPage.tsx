import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Wordmark } from "@/shared/components/Wordmark";

// A printable QR code for marketing: posters, flyers, booth screens.
// Scanning it opens /visit, where a visitor enters their email and views the dashboard read-only.
export default function VisitQrPage() {
  const link = `${window.location.origin}/visit`;
  const [src, setSrc] = useState("");

  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 720, errorCorrectionLevel: "M", color: { dark: "#1A1A1A", light: "#FFFFFF" } })
      .then(setSrc)
      .catch(() => setSrc(""));
  }, [link]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-white px-5 py-10 text-[#1A1A1A]">
      <Wordmark height={32} label="SITE14" className="block text-[#4A4740]" />
      <h1 className="text-center text-3xl font-semibold tracking-tight">Scan to see the live dashboard</h1>
      <p className="max-w-sm text-center text-base text-[#5C5A55]">
        Enter your email and look around as a manager. View only.
      </p>
      {src ? (
        <img src={src} alt={`QR code for ${link}`} className="size-72 rounded-xl border p-3" />
      ) : (
        <div className="size-72 animate-pulse rounded-xl bg-neutral-100" />
      )}
      <p className="font-mono text-sm text-[#5C5A55]">{link}</p>
      <div className="flex gap-3 print:hidden">
        <Button onClick={() => window.print()}>
          <Printer className="size-4" /> Print
        </Button>
        {src && (
          <a href={src} download="site14-visit-qr.png" className={buttonVariants({ variant: "outline" })}>
            Download PNG
          </a>
        )}
      </div>
    </main>
  );
}
