import { REMOTE_INPUT_TIMEOUT } from '../../config/configs/network.js';
import type { FixedStep } from '../../engine/loop/fixedStep.js';
import type { Input, Player } from '../entities/player.js';
import { step } from '../world/step.js';
import type { World } from '../world/types.js';

export function neutralInput(player: Player | undefined): Input {
  return {
    x: 0,
    z: 0,
    grab: player?.grab ?? 0,
    dash: player?.dash ?? 0,
    stabilize: player?.stabilize ?? 0,
  };
}

export function advanceAuthoritative(
  w: World,
  fixedStep: FixedStep,
  dt: number,
  local: Input,
  remoteInput: Input,
  remoteAge: number,
): void {
  fixedStep.advance(dt, () => {
    const remote = remoteAge < REMOTE_INPUT_TIMEOUT ? remoteInput : neutralInput(w.players[1]);
    step(w, [local, remote]);
  });
}
