import type { Status } from "@/lib/repairs";

export type QueueItem = {
  id: string;
  device: string;
  problem: string;
  client: string;
  slot: string;
  status: Status;
};

// Sample data. Later this comes from your backend: only the devices assigned to the logged-in engineer.
export const QUEUE: QueueItem[] = [
  { id: "1045", device: "Dell XPS 13", problem: "Does not boot after an update", client: "Maria Ionescu", slot: "Mon 30 Nov, 10:00", status: "received" },
  { id: "1046", device: "PlayStation 4", problem: "Overheating, loud fan", client: "Radu Popescu", slot: "Mon 30 Nov, 11:30", status: "received" },
  { id: "1047", device: 'Samsung TV 43"', problem: "No picture, sound works", client: "Elena Dumitru", slot: "Tue 1 Dec, 09:00", status: "diagnosed" },
  { id: "1042", device: "iPhone 11", problem: "Screen replacement", client: "Ana Marin", slot: "Fri 27 Nov, 11:40", status: "in-repair" },
  { id: "1043", device: "MacBook Air 2017", problem: "Keyboard not responding", client: "Vlad Stan", slot: "Thu 26 Nov, 14:20", status: "waiting-parts" },
  { id: "1044", device: "Lenovo T480", problem: "SSD replacement", client: "Ioana Pavel", slot: "Mon 23 Nov, 10:05", status: "ready" },
];
