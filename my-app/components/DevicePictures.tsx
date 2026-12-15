"use client";

import { useEffect, useState } from "react";
import { getDevicePictureUrls } from "@/lib/device-pictures";

// The pictures taken when the device was registered. Shows nothing if there are none.
export default function DevicePictures({ deviceId }: { deviceId: string }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setUrls(await getDevicePictureUrls(deviceId));
      } catch {
        setFailed(true);
      }
    }
    load();
  }, [deviceId]);

  if (failed) {
    return <p className="mt-6 text-sm text-muted">The pictures could not be loaded.</p>;
  }

  if (urls.length === 0) return null;

  return (
    <section className="mt-6" aria-labelledby="pictures-title">
      <h2 id="pictures-title" className="text-sm font-semibold">
        Pictures from registration
      </h2>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {urls.map((url, i) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Picture ${i + 1} of the device`}
                className="aspect-square w-full rounded-lg border border-border object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
