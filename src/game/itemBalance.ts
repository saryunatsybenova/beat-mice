import type { GameStage } from './GameState';
import type { UsefulItemType } from './visuals';

interface ItemAvailability {
  canOfferHealing: boolean;
  hasShield: boolean;
  hasCoinBonus: boolean;
  hasFlowerCharge: boolean;
}

export function availableItems(stage: GameStage, state: ItemAvailability): UsefulItemType[] {
  if (stage < 3) return [];
  const choices: UsefulItemType[] = ['cheese', 'bigCheese'];
  if (state.canOfferHealing) choices.push('heart');
  if (!state.hasShield) choices.push('shield');
  if (stage >= 4) {
    choices.push('glasses', 'clover');
    if (!state.hasCoinBonus) choices.push('coin');
    if (state.canOfferHealing && !state.hasFlowerCharge) choices.push('flower');
  }
  return choices;
}

export function drawUsefulItem(choices: readonly UsefulItemType[], random = Math.random): UsefulItemType | undefined {
  if (choices.length === 0) return;
  return choices[Math.floor(random() * choices.length)];
}
