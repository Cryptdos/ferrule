/**
 * What the 3D view's bar sets, kept for the session with the editor, as it goes into a tile and out (v0.9 E129): how much of
 * the walls is seen, 0 to 1, out of Simulate and in it, each as it was left (v0.9 E884), and its door.
 */
export interface View3d {
  walls: number;
  simWalls: number;
  open: boolean;
}
export const newView3d = (): View3d => ({ walls: 0.15, simWalls: 1, open: false });
/** Which of the two the slider sets, and the walls take: solid in Simulate till it's moved there, so what's lit is what's seen. */
export const wallsKey = (simulating: boolean): "walls" | "simWalls" => (simulating ? "simWalls" : "walls");
