import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { WorldScene } from '../scenes/WorldScene';
import { HudController } from '../ui/HudController';

export function startBondWorldGame(): {
  game: Phaser.Game;
  worldScene: WorldScene;
  hud: HudController;
} {
  const worldScene = new WorldScene();
  const hudRoot = document.getElementById('hud-root');
  if (!hudRoot) {
    throw new Error('Missing #hud-root element');
  }

  const hud = new HudController(hudRoot, {
    onAttack: () => worldScene.triggerPrimaryAttack(),
    onInteract: () => worldScene.triggerInteract(),
    onToggleSit: () => worldScene.toggleSit(),
    onTriggerEmote: (emote) => worldScene.triggerEmote(emote),
    onToggleMute: () => worldScene.audio.toggleMute(),
    onSetVolume: (vol) => worldScene.audio.setVolume(vol),
    onSetCameraZoom: (zoom) => worldScene.setCameraZoom(zoom),
    onRenameHero: (name) => worldScene.renameHero(name),
    onSendChat: (text) => {
      if (!worldScene.player) return;
      worldScene.pushChat('local', worldScene.player.state.name, text);
    },
    onUseQuickSlot: (slot) => worldScene.useQuickSlot(slot),
    onUseItem: (uid) => worldScene.useInventoryItem(uid),
    onEquipItem: (uid) => worldScene.equipInventoryItem(uid),
    onUnequipSlot: (slot) => worldScene.unequipSlot(slot),
    onDropItem: (uid) => worldScene.dropInventoryItem(uid),
    onSortInventory: () => worldScene.sortInventory(),
    onSpendAttribute: (attr) => worldScene.spendAttribute(attr),
    onAcceptQuest: (questId) => worldScene.acceptQuest(questId),
    onClaimQuest: (questId) => worldScene.claimQuest(questId),
    onBuyItem: (itemId) => worldScene.buyShopItem(itemId),
    onSellItem: (uid) => worldScene.sellShopItem(uid),
    onCraftRecipe: (recipeId) => worldScene.craftBlacksmithRecipe(recipeId),
    onDepositBank: (uid) => worldScene.depositBankItem(uid),
    onWithdrawBank: (uid) => worldScene.withdrawBankItem(uid),
    onFastTravel: (regionId) => worldScene.fastTravelToRegion(regionId),
    onDialogueClosed: () => {
      worldScene.setInputBlocked(false);
    },
  });

  worldScene.setCallbacks({
    onMapReady: (map) => hud.setWorldMap(map),
    onStateChange: (
      player,
      zoneName,
      zoneCode,
      safeZone,
      monsterBlips,
      activeBoss,
      selectedTarget,
      isSitting
    ) => {
      hud.updatePlayer(
        player.state,
        zoneName,
        zoneCode,
        safeZone,
        monsterBlips,
        activeBoss,
        selectedTarget,
        isSitting
      );
    },
    onChatMessage: (msg) => hud.addChatMessage(msg),
    onDialogueOpen: (interactable) => {
      worldScene.setInputBlocked(true);
      hud.openDialogue(interactable);
    },
    onDialogueAdvance: () => hud.advanceDialogue(),
    onTogglePanel: (panel) => hud.togglePanel(panel),
    onFocusChat: () => hud.focusChat(),
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    backgroundColor: '#101522',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, worldScene],
  };

  const game = new Phaser.Game(config);
  return { game, worldScene, hud };
}
