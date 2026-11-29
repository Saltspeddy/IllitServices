export type Status = "received" | "diagnosed" | "in-repair" | "waiting-parts" | "ready";

// The order here is the order of the progress bar.
export const STEPS: { key: Status; label: string; short: string }[] = [
  { key: "received", label: "Received", short: "Received" },
  { key: "diagnosed", label: "Diagnosed", short: "Diagnosed" },
  { key: "in-repair", label: "In repair", short: "In repair" },
  { key: "waiting-parts", label: "Waiting for parts", short: "Parts" },
  { key: "ready", label: "Ready for pickup", short: "Ready" },
];

export type Device = {
  id: string;
  name: string;
  problem: string;
  status: Status;
  engineer: string;
  estimatedReady: string;
  costRequest?: { description: string; amount: number }; // RON
  activity: { text: string; time: string }[];
};

// Sample data. Later this will come from your backend / database.
export const DEVICES: Device[] = [
  {
    id: "1042",
    name: "iPhone 11",
    problem: "Screen replacement",
    status: "in-repair",
    engineer: "Andrei P.",
    estimatedReady: "Thu, 3 Dec",
    costRequest: { description: "The battery is also swollen. Replace it?", amount: 120 },
    activity: [
      { text: "Status changed to In repair", time: "Today, 10:24" },
      { text: "Diagnosed: screen and battery", time: "Yesterday, 16:02" },
      { text: "Device received", time: "Fri, 27 Nov, 11:40" },
    ],
  },
  {
    id: "1043",
    name: "MacBook Air 2017",
    problem: "Keyboard not responding",
    status: "waiting-parts",
    engineer: "Ioana M.",
    estimatedReady: "Mon, 7 Dec",
    activity: [
      { text: "Waiting for a replacement keyboard", time: "Today, 09:10" },
      { text: "Device received", time: "Thu, 26 Nov, 14:20" },
    ],
  },
  {
    id: "1044",
    name: "Lenovo T480",
    problem: "SSD replacement",
    status: "ready",
    engineer: "Andrei P.",
    estimatedReady: "Ready now",
    activity: [
      { text: "Your device is ready for pickup", time: "Yesterday, 17:45" },
      { text: "Device received", time: "Mon, 23 Nov, 10:05" },
    ],
  },
];

export function getDevice(id: string) {
  return DEVICES.find((d) => d.id === id);
}
