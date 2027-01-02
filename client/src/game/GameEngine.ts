import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { WorldScene } from '../scenes/WorldScene';
import { HudController } from '../ui/HudController';
import { SaveSystem } from '../systems/SaveSystem';
import { signInWithGoogle, signOutGoogle, subscribeAuth } from '../firebase';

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
    onSendChat: (text) => worldScene.sendOnlineChat(text),
    onCreateParty: () => worldScene.network.createParty(),
    onJoinParty: (codeOrId) => worldScene.network.joinParty(codeOrId),
    onLeaveParty: () => worldScene.network.leaveParty(),
    onCreateGuild: (name, tag) => worldScene.network.createGuild(name, tag),
    onJoinGuild: (guildId) => worldScene.network.joinGuild(guildId),
    onLeaveGuild: () => worldScene.network.leaveGuild(),
    onTogglePvp: (enabled) => worldScene.network.togglePvp(enabled),
    onUseQuickSlot: (slot) => worldScene.useQuickSlot(slot),
    onUseItem: (uid) => worldScene.useInventoryItem(uid),
    onEquipItem: (uid) => worldScene.equipInventoryItem(uid),
    onUnequipSlot: (slot) => worldScene.unequipSlot(slot),
    onDropItem: (uid) => worldScene.dropInventoryItem(uid),
    onSortInventory: () => worldScene.sortInventory(),
    onSpendAttribute: (attr) => worldScene.spendAttribute(attr),
    onChangeJobClass: (jobClass, resetStats) => worldScene.changeJobClass(jobClass, resetStats),
    onResetAttributes: () => worldScene.resetAttributes(),
    onAcceptQuest: (questId) => worldScene.acceptQuest(questId),
    onClaimQuest: (questId) => worldScene.claimQuest(questId),
    onBuyItem: (itemId) => worldScene.buyShopItem(itemId),
    onSellItem: (uid) => worldScene.sellShopItem(uid),
    onCraftRecipe: (recipeId) => worldScene.craftBlacksmithRecipe(recipeId),
    onDepositBank: (uid) => worldScene.depositBankItem(uid),
    onWithdrawBank: (uid) => worldScene.withdrawBankItem(uid),
    onFastTravel: (regionId) => worldScene.fastTravelToRegion(regionId),
    onSaveGame: async () => {
      if (!worldScene.player) return;
      const res = await SaveSystem.saveCloud(worldScene.player.state);
      hud.showToast(res.message, res.ok ? 'quest' : 'default');
      worldScene.pushChat('system', 'ระบบเซฟ', res.message);
    },
    onLoadGame: async () => {
      const res = await SaveSystem.loadCloud();
      if (res.ok && res.state) {
        worldScene.loadSavedPlayerState(res.state);
        hud.showToast(res.message, 'quest');
      } else {
        hud.showToast(res.message, 'default');
      }
    },
    onSignInGoogle: async () => {
      try {
        const user = await signInWithGoogle();
        hud.setAuthUser(user.displayName || user.email || 'ผู้กล้า Google', user.email || '');
        hud.showToast(`เข้าสู่ระบบ Google แล้ว (${user.displayName || user.email}) — เชื่อมต่อ PostgreSQL Cloud พร้อมใช้งาน!`, 'quest');
        const loaded = await SaveSystem.loadCloud();
        if (loaded.ok && loaded.state && worldScene.player) {
          worldScene.loadSavedPlayerState(loaded.state);
          hud.showToast(loaded.message, 'quest');
        }
      } catch (err) {
        hud.showToast(`เข้าสู่ระบบ Google ไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    onSignOutGoogle: async () => {
      await signOutGoogle();
      hud.setAuthUser(null, null);
      hud.showToast('ออกจากระบบ Google แล้ว (กลับสู่โหมด Local Save)');
    },
    onDialogueClosed: () => {
      worldScene.setInputBlocked(false);
    },
  });

  subscribeAuth((user) => {
    if (user) {
      hud.setAuthUser(user.displayName || user.email || 'ผู้กล้า Google', user.email || '');
      void SaveSystem.loadCloud().then((loaded) => {
        if (loaded.ok && loaded.state && worldScene.player) {
          const local = SaveSystem.loadLocal();
          const cloudTime = loaded.savedAt ? Date.parse(loaded.savedAt) : 0;
          const localTime = local.savedAt ? Date.parse(local.savedAt) : 0;
          if (!local.ok || cloudTime >= localTime) {
            worldScene.loadSavedPlayerState(loaded.state, true);
            hud.hideEntryOverlay();
            hud.showToast(
              `☁ เล่นต่ออัตโนมัติจาก PostgreSQL: ${loaded.state.name} (Lv.${loaded.state.level})`,
              'quest'
            );
          }
        }
      });
    } else {
      hud.setAuthUser(null, null);
    }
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
    onSocialUpdate: (social) => hud.updateSocialState(social),
    onAutoResumed: (state) => {
      hud.hideEntryOverlay();
      hud.showToast(`▶ โหลดเซฟอัตโนมัติ: ${state.name} (Lv.${state.level}) พร้อมเล่นต่อทันที!`, 'quest');
    },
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
