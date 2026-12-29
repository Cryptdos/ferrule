/**
 * What's being dragged on the network concept (v0.9 E647): held apart from the view so what's dragged out of another
 * window drops on the concept's networks as one from the concept does.
 */
import type { Dragged } from "../../core/nettopo";

export const drag = $state<{ what: Dragged | null }>({ what: null });
