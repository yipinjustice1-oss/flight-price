import type { Hall, ItemId } from "./room-items";
export interface Stop { az: number; item: ItemId | null }
export interface SpotView { item: ItemId; x: number; y: number; shown: boolean }
export interface RoomView { show(hall: Hall): void; turn(by: number): void; focus(item: ItemId | null): void; track(stops: Stop[], p: number): void; setDark(dark: boolean): void; draw(): void; dispose(): void }
export function createRoom(canvas: HTMLCanvasElement, on: { onPick(item: ItemId | null): void; onView(spots: SpotView[]): void; calm(): boolean }): RoomView;
