import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/warcraftcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/warcraftcn/card";

interface QRScannerProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

type Html5QrcodeType = import("html5-qrcode").Html5Qrcode;

export function QRScanner({ onScan, onClose }: QRScannerProps) {
  const scannerRef = useRef<Html5QrcodeType | null>(null);
  const onScanRef = useRef(onScan);

  const [error, setError] = useState("");

  onScanRef.current = onScan;

  useEffect(() => {
    let cancelled = false;
    let started = false;
    let stopRequested = false;

    let scanner: Html5QrcodeType | null = null;

    const stopScanner = async () => {
      stopRequested = true;

      if (!scanner || !started) return;

      started = false;
      scannerRef.current = null;

      try {
        await scanner.stop();
        scanner.clear();
      } catch (err) {
        console.error("Error stopping scanner:", err);
      }
    };

    const startScanner = async () => {
      try {
        // Loaded only when QRScanner mounts
        const { Html5Qrcode } = await import("html5-qrcode");

        if (cancelled) return;

        scanner = new Html5Qrcode("qr-reader");
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText) => {
            if (cancelled || stopRequested) return;

            // Stop camera before triggering navigation/state changes
            void stopScanner().finally(() => {
              onScanRef.current(decodedText);
            });
          },
          () => {
            // No QR code detected yet
          },
        );

        started = true;

        // Component might have unmounted during camera initialization
        if (cancelled || stopRequested) {
          await stopScanner();
        }
      } catch (err) {
        console.error("Error starting scanner:", err);

        if (!cancelled) {
          setError("Failed to access camera. Please check permissions.");
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, []);

  const handleClose = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Scan QR Code</CardTitle>
          <CardDescription>
            Point your camera at the QR code displayed on the host's screen
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div id="qr-reader" className="w-full" />

          {error && <div className="text-sm text-red-500">{error}</div>}

          <Button variant="frame" onClick={handleClose} className="w-full">
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
