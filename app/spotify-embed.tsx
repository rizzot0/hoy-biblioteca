"use client";

import { useEffect, useRef } from "react";

type EmbedController = {
  destroy: () => void;
};

type IFrameAPI = {
  createController: (
    element: HTMLElement,
    options: { uri: string; width: number | string; height: number; theme?: string },
    callback: (controller: EmbedController) => void,
  ) => void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
  }
}

let iframeApi: IFrameAPI | null = null;
const waiters: Array<(api: IFrameAPI) => void> = [];
let scriptStarted = false;

function loadIFrameAPI(): Promise<IFrameAPI> {
  if (iframeApi) return Promise.resolve(iframeApi);

  return new Promise((resolve) => {
    waiters.push(resolve);
    if (scriptStarted || typeof window === "undefined") return;
    scriptStarted = true;

    window.onSpotifyIframeApiReady = (api) => {
      iframeApi = api;
      for (const waiter of waiters.splice(0)) waiter(api);
    };

    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    document.body.appendChild(script);
  });
}

export function SpotifyEmbed({
  uri,
  title,
  height = 152,
}: {
  uri: string;
  title: string;
  height?: number;
}) {
  const slotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;

    const target = document.createElement("div");
    slot.replaceChildren(target);

    let cancelled = false;
    let controller: EmbedController | null = null;

    loadIFrameAPI().then((api) => {
      if (cancelled) return;
      api.createController(target, { uri, width: "100%", height, theme: "dark" }, (embed) => {
        if (cancelled) {
          embed.destroy();
          return;
        }
        controller = embed;
      });
    });

    return () => {
      cancelled = true;
      controller?.destroy();
    };
  }, [uri, height]);

  return <div className="embed" style={{ height }} ref={slotRef} aria-label={title} />;
}
