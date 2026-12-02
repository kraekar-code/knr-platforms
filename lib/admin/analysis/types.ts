/** What the capture reads off a page. Facts feed the judge and are shown on the business sheet. */
export type PageFacts = {
  textLength: number;
  imageCount: number;
  /** Images rendered at least 300 px wide. */
  largeImageCount: number;
  hasViewportMeta: boolean;
  /** The page is wider than a phone screen: it overflows sideways or renders zoomed out. */
  mobileHorizontalOverflow: boolean;
  hasAbout: boolean;
  hasServicesOrMenu: boolean;
  hasHours: boolean;
  hasContact: boolean;
  copyrightYear: number | null;
  builder: string | null;
  https: boolean;
  title: string | null;
};

/** JPEG bytes. "Top" is the first screen, "Full" the whole page up to a height cap. */
export type Screenshots = { desktopTop: Uint8Array; desktopFull: Uint8Array; mobileTop: Uint8Array; mobileFull: Uint8Array };

export type CaptureFailure = "dns" | "parking" | "http5xx" | "blocked" | "timeout" | "other";

export type CaptureResult =
  | { ok: true; finalUrl: string; facts: PageFacts; visibleText: string; screenshots: Screenshots }
  | { ok: false; reason: CaptureFailure; detail: string; finalUrl: string | null };

export type CapturePage = (url: string) => Promise<CaptureResult>;
