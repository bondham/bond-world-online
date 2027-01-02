import {
  ALL_STORY_QUESTS,
  ATTRIBUTE_META,
  BLACKSMITH_RECIPES,
  EXPLORATION_DISCOVERY_POINTS,
  getAttributeUpgradeCost,
  getJobBonusAttributes,
  ITEMS_BY_ID,
  JOB_CLASS_LIST,
  JOB_CLASSES,
  MAIN_QUEST_CHAINS,
  MERCHANT_SHOP_ITEMS,
  PLANNED_WORLD_REGIONS,
  QUEST_CATALOG,
  RARITY_COLORS,
  STORY_LORE_ENTRIES,
  STORY_REGIONS,
  TILE_SIZE,
  type AttributeKey,
  type ChatMessage,
  type EquipmentSlot,
  type ItemDefinition,
  type ItemRarity,
  type JobClassId,
  type OnlineSocialState,
  type PlayerState,
  type WorldInteractable,
} from '@bond-world/shared';
import type { ActiveBossHudInfo, TargetHudInfo } from '../scenes/WorldScene';
import type { EmoteType } from '../entities/Player';
import { TILE_MINIMAP_COLORS, type BuiltWorldMap } from '../systems/MapBuilder';
import { QuestSystem } from '../systems/QuestSystem';

function getItemIconUrl(def: ItemDefinition): string {
  if (def.category === 'weapon') return `/assets/items/weapons/${def.id}.png?v=7`;
  if (
    def.category === 'armor' ||
    def.category === 'helmet' ||
    def.category === 'boots' ||
    def.category === 'accessory'
  ) {
    return `/assets/items/armor/${def.id}.png?v=7`;
  }
  return `/assets/items/potions/${def.id}.png?v=7`;
}

const SLOT_LABELS_TH: Record<EquipmentSlot, string> = {
  weapon: 'อาวุธ',
  armor: 'ชุดเกราะ',
  helmet: 'หมวก',
  boots: 'รองเท้า',
  accessory: 'เครื่องประดับ',
};

const RARITY_LABELS_TH: Record<ItemRarity, string> = {
  common: 'ทั่วไป',
  uncommon: 'ไม่ธรรมดา',
  rare: 'หายาก',
  epic: 'มหากาพย์',
  legendary: 'ตำนาน',
};

const RARITY_TIER_CODE: Record<ItemRarity, string> = {
  common: 'C',
  uncommon: 'U',
  rare: 'R',
  epic: 'E',
  legendary: 'L',
};

type UiIconName =
  | 'sword'
  | 'bow'
  | 'shield'
  | 'scroll'
  | 'book'
  | 'crown'
  | 'cloud'
  | 'save'
  | 'lock'
  | 'chat'
  | 'menu'
  | 'heart'
  | 'star'
  | 'drop'
  | 'check'
  | 'spark';

function uiIcon(name: UiIconName): string {
  const paths: Record<UiIconName, string> = {
    sword: '<path d="M12 2h2v2l-5 5 1 1-1 1-2-2-2 2-1-1 2-2-2-2 1-1 1 1 5-5zM3 11l2 2-2 2H1v-2l2-2z"/>',
    bow: '<path d="M4 2h3v2H6v8h1v2H4v-2H3V4h1V2zm5 5h4v2H9V7zm3-2h2v6h-2V5z"/>',
    shield: '<path d="M3 2h10v6c0 3.5-2.5 5.5-5 6.5C5.5 13.5 3 11.5 3 8V2zm2 2v4c0 2 1.3 3.4 3 4.2 1.7-.8 3-2.2 3-4.2V4H5z"/>',
    scroll: '<path d="M3 2h9v2h2v8h-2v2H3v-2H2V4h1V2zm2 3v6h6V5H5zm1 1h4v1H6V6zm0 2h4v1H6V8z"/>',
    book: '<path d="M2 3h5v10H2V3zm7 0h5v10H9V3zM4 5v6h1V5H4zm7 0v6h1V5h-1z"/>',
    crown: '<path d="M2 12V5l3 3 3-4 3 4 3-3v7H2zm1 1h10v1H3v-1z"/>',
    cloud: '<path d="M5 6h1V5h4v1h2v1h2v4H2V8h2V7h1V6z"/>',
    save: '<path d="M2 2h10l2 2v10H2V2zm2 2v4h6V4H4zm1 6v2h6v-2H5z"/>',
    lock: '<path d="M5 6V4h6v2h2v8H3V6h2zm2-1v1h2V5H7zm0 4v3h2V9H7z"/>',
    chat: '<path d="M2 3h12v8H6l-3 3v-3H2V3zm2 2v4h8V5H4z"/>',
    menu: '<path d="M2 3h12v2H2V3zm0 4h12v2H2V7zm0 4h12v2H2v-2z"/>',
    heart: '<path d="M4 3h3v1h2V3h3v1h1v4l-5 5-5-5V4h1V3z"/>',
    star: '<path d="M7 1h2v4h4v2H9v4l-1 2-1-2V7H3V5h4V1z"/>',
    drop: '<path d="M7 2h2v2h1v2h1v4h-1v2H6v-2H5V6h1V4h1V2z"/>',
    check: '<path d="M12 4l2 2-7 7-4-4 2-2 2 2 5-5z"/>',
    spark: '<path d="M7 2h2v4h4v2H9v4H7V8H3V6h4V2z"/>',
  };
  return `<svg class="ui-svg-icon" viewBox="0 0 16 16" aria-hidden="true">${paths[name]}</svg>`;
}

const ROLE_LABELS_TH: Record<string, string> = {
  'Quest Giver': 'ผู้มอบเควสต์',
  'Town Guide': 'ผู้นำทาง',
  Healer: 'นักบวชรักษา',
  Blacksmith: 'ช่างตีเหล็ก',
  Merchant: 'แม่ค้า',
  Banker: 'นายธนาคาร',
};

export type HudPanel =
  | 'inventory'
  | 'character'
  | 'map'
  | 'skills'
  | 'quests'
  | 'shop'
  | 'blacksmith'
  | 'bank'
  | 'party'
  | 'settings'
  | 'menu'
  | null;

export interface HudActions {
  onAttack: () => void;
  onInteract: () => void;
  onToggleSit: () => void;
  onTriggerEmote: (emote: EmoteType) => void;
  onToggleMute: () => boolean;
  onSetVolume: (vol: number) => void;
  onSetCameraZoom: (zoom: number) => void;
  onRenameHero: (name: string) => void;
  onSendChat: (text: string) => void;
  onUseQuickSlot?: (slot: number) => void;
  onUseItem?: (uid: string) => void;
  onEquipItem?: (uid: string) => void;
  onUnequipSlot?: (slot: EquipmentSlot) => void;
  onDropItem?: (uid: string) => void;
  onSortInventory?: () => void;
  onSpendAttribute?: (attr: AttributeKey) => void;
  onChangeJobClass?: (jobClass: JobClassId, resetStats?: boolean) => void;
  onResetAttributes?: () => void;
  onAcceptQuest?: (questId: string) => void;
  onClaimQuest?: (questId: string) => void;
  onBuyItem?: (itemId: string) => void;
  onSellItem?: (uid: string) => void;
  onCraftRecipe?: (recipeId: string) => void;
  onDepositBank?: (uid: string) => void;
  onWithdrawBank?: (uid: string) => void;
  onFastTravel?: (regionId: string) => void;
  onSaveGame?: () => void | Promise<void>;
  onLoadGame?: () => void | Promise<void>;
  onSignInGoogle?: () => void | Promise<void>;
  onSignOutGoogle?: () => void | Promise<void>;
  onCreateParty?: () => void;
  onJoinParty?: (codeOrId: string) => void;
  onLeaveParty?: () => void;
  onCreateGuild?: (name: string, tag: string) => void;
  onJoinGuild?: (guildId: string) => void;
  onLeaveGuild?: () => void;
  onTogglePvp?: (enabled: boolean) => void;
  onDialogueClosed: () => void;
}

export class HudController {
  private root: HTMLElement;
  private actions: HudActions;
  private activePanel: HudPanel = null;
  private characterTab: 'status' | 'equipment' | 'job' = 'status';
  private questTab: 'active' | 'chronicles' | 'history' | 'lore' = 'active';
  private socialTab: 'party' | 'guild' | 'pvp' = 'party';
  private socialState: OnlineSocialState = {
    selfId: null,
    connected: false,
    onlineCount: 1,
    players: [],
    parties: [],
    guilds: [],
    pvpLeaderboard: [],
  };
  private selectedInvUid: string | null = null;
  private activeDialogue: { interactable: WorldInteractable; page: number } | null = null;
  private latestPlayer: PlayerState | null = null;
  private latestZone = { name: 'เมืองบอนด์เฮเวน', code: 'พื้นที่ 01', safe: true };
  private worldMap: BuiltWorldMap | null = null;
  private minimapBaseCanvas: HTMLCanvasElement | null = null;
  private monsterBlips: Array<{ x: number; y: number; isBoss?: boolean }> = [];
  private lastModalHash = '';
  private currentVolume = 0.22;
  private currentZoom = 1.5;
  private isMuted = false;
  private selectedJobClass: JobClassId = 'swordsman';
  private authUserName: string | null = null;
  private authUserEmail: string | null = null;

  // DOM refs
  private hpFill!: HTMLElement;
  private hpText!: HTMLElement;
  private mpFill!: HTMLElement;
  private mpText!: HTMLElement;
  private expFill!: HTMLElement;
  private expText!: HTMLElement;
  private levelBadge!: HTMLElement;
  private playerNameEl!: HTMLElement;
  private goldEl!: HTMLElement;
  private zoneLabelEl!: HTMLElement;
  private zoneBadgeEl!: HTMLElement;
  private coordsEl!: HTMLElement;
  private minimapCanvas!: HTMLCanvasElement;
  private chatLogEl!: HTMLElement;
  private chatInputEl!: HTMLInputElement;
  private dialogueEl!: HTMLElement;
  private modalEl!: HTMLElement;
  private bossBarEl!: HTMLElement;
  private toastStackEl!: HTMLElement;
  private tooltipEl!: HTMLElement;
  private emoteTrayEl!: HTMLElement;
  private sitBtn!: HTMLButtonElement;
  private hpPotionBtn!: HTMLButtonElement;
  private mpPotionBtn!: HTMLButtonElement;
  private hpPotionQtyEl!: HTMLElement;
  private mpPotionQtyEl!: HTMLElement;
  private entryOverlayEl!: HTMLElement;
  private questTrackerEl!: HTMLElement;

  constructor(root: HTMLElement, actions: HudActions) {
    this.root = root;
    this.actions = actions;
    this.renderShell();
  }

  private renderShell(): void {
    const v = '?v=7';
    this.root.innerHTML = `
      <!-- Top-Left Player Status Card -->
      <div class="hud-surface hud-player-card">
        <div class="hud-portrait-wrap">
          <img src="/assets/ui/icons/portrait_hero.png${v}" class="hud-portrait-img" alt="รูปตัวละคร" />
          <img src="/assets/ui/canva/canva_portrait_frame.png${v}" class="hud-portrait-frame" alt="" />
          <div class="hud-level-badge" id="hud-level">Lv.1</div>
        </div>
        <div class="hud-bars">
          <div class="hud-name-row">
            <span id="hud-name">Bond</span>
            <span class="hud-gold"><img src="/assets/ui/icons/gold_coin.png${v}" class="gold-coin-icon" alt="G" /><span id="hud-gold">50 G</span></span>
          </div>
          <div class="bar-row bar-hp" role="progressbar" aria-label="พลังชีวิต">
            <div class="bar-fill" id="hud-hp-fill" style="width:100%"></div>
            <div class="bar-text" id="hud-hp-text">HP 100 / 100</div>
          </div>
          <div class="bar-row bar-mp" role="progressbar" aria-label="มานา">
            <div class="bar-fill" id="hud-mp-fill" style="width:100%"></div>
            <div class="bar-text" id="hud-mp-text">MP 50 / 50</div>
          </div>
          <div class="bar-row bar-exp" role="progressbar" aria-label="ค่าประสบการณ์">
            <div class="bar-fill" id="hud-exp-fill" style="width:0%"></div>
            <div class="bar-text" id="hud-exp-text">EXP 0 / 100</div>
          </div>
        </div>
      </div>

      <!-- Mobile Top-Right Utility Cluster (<= 599px) -->
      <div class="hud-mobile-utils" aria-label="เครื่องมือด่วน">
        <button class="mobile-util-btn" data-panel="map" aria-label="เปิดแผนที่โลก" title="แผนที่โลก">
          <img src="/assets/ui/icons/ui_map.png${v}" alt="" />
        </button>
        <button class="mobile-util-btn" data-panel="quests" aria-label="เปิดกระดานเควสต์" title="เควสต์">
          <img src="/assets/ui/icons/ui_quest.png${v}" alt="" />
        </button>
        <button class="mobile-util-btn" id="hud-mobile-chat-btn" aria-label="เปิดหน้าต่างแชท" title="แชท">
          ${uiIcon('chat')}
        </button>
      </div>

      <!-- Top-Center Boss / Target Health Bar -->
      <div class="retro-panel hud-boss-bar hidden" id="hud-boss-bar"></div>

      <!-- Toast Notifications Stack -->
      <div class="hud-toast-stack" id="hud-toast-stack" aria-live="polite"></div>

      <!-- Top-Right Mini-map (Desktop & Tablet) -->
      <div class="hud-surface hud-minimap-card">
        <div class="hud-zone-header">
          <span id="hud-zone-label">พื้นที่ 01: เมืองบอนด์เฮเวน</span>
          <span class="zone-badge safe" id="hud-zone-badge">ปลอดภัย</span>
        </div>
        <canvas id="minimap-canvas" width="166" height="116" title="คลิกเพื่อเปิดแผนที่โลก"></canvas>
        <div class="hud-coords" id="hud-coords">พิกัด X: 16  Y: 15</div>
      </div>

      <!-- Compact Active Quest Tracker (Desktop & Tablet) -->
      <div class="hud-surface hud-quest-tracker" id="hud-quest-tracker"></div>

      <!-- Bottom-Left Chat Window (Desktop) / Drawer (Mobile & Tablet) -->
      <div class="hud-surface hud-chat" id="hud-chat">
        <div class="chat-header-mobile">
          <span>${uiIcon('chat')} แชทโลก</span>
          <button type="button" class="modal-close" id="hud-chat-close-btn" aria-label="ปิดแชท">X</button>
        </div>
        <div class="chat-log" id="hud-chat-log"></div>
        <form class="chat-form" id="hud-chat-form">
          <input
            type="text"
            class="chat-input"
            id="hud-chat-input"
            placeholder="กด [Enter] เพื่อพิมพ์แชท..."
            maxlength="120"
            autocomplete="off"
          />
        </form>
      </div>

      <!-- Emote Tray -->
      <div class="retro-panel hud-emote-tray hidden" id="hud-emote-tray">
        <button class="emote-btn" data-emote="hi">ทักทาย!</button>
        <button class="emote-btn" data-emote="heart">${uiIcon('heart')} รักเลย</button>
        <button class="emote-btn" data-emote="cheer">${uiIcon('star')} เย่!</button>
        <button class="emote-btn" data-emote="alert">! ตกใจ</button>
        <button class="emote-btn" data-emote="sweat">${uiIcon('drop')} เหงื่อตก</button>
      </div>

      <!-- Bottom-Center Action Bar (Full on Desktop, 5 Core + Menu Drawer on Mobile) -->
      <div class="hud-surface hud-action-bar" role="toolbar" aria-label="แถบคำสั่งหลัก">
        <button class="action-btn" data-action="attack" title="โจมตีด้วยดาบ (Space / คลิกมอนสเตอร์)" aria-label="โจมตี">
          <span class="action-key">SPC</span>
          <img src="/assets/ui/icons/ui_slash.png${v}" class="action-icon" alt="" />
          <span>โจมตี</span>
        </button>
        <button class="action-btn" data-action="interact" title="พูดคุย NPC / เปิดหีบ / เก็บของ (E / คลิก)" aria-label="คุยหรือเก็บของ">
          <span class="action-key">E</span>
          <img src="/assets/ui/icons/ui_talk.png${v}" class="action-icon" alt="" />
          <span>คุย/เก็บ</span>
        </button>
        <button class="action-btn desktop-secondary" id="hud-sit-btn" data-action="sit" title="นั่งพักฟื้นฟู HP/MP เร็วขึ้น (Insert)" aria-label="นั่งพัก">
          <span class="action-key">INS</span>
          <img src="/assets/ui/icons/ui_sit.png${v}" class="action-icon" alt="" />
          <span>นั่งพัก</span>
        </button>
        <button class="action-btn desktop-secondary" id="hud-emote-toggle" title="แสดงท่าทางและอารมณ์" aria-label="อารมณ์">
          <img src="/assets/ui/icons/ui_emote.png${v}" class="action-icon" alt="" />
          <span>อารมณ์</span>
        </button>
        <button class="action-btn" id="hud-hp-pot-btn" data-action="quick-1" title="ดื่มยาเพิ่มเลือด (ปุ่ม 1)" aria-label="ดื่มยาเลือด">
          <span class="action-qty" id="qty-hp-pot">5</span>
          <span class="action-key">1</span>
          <img src="/assets/items/potions/hp_potion_small.png${v}" class="action-icon" alt="" />
          <span>ยาเลือด</span>
        </button>
        <button class="action-btn" id="hud-mp-pot-btn" data-action="quick-2" title="ดื่มยาเพิ่มมานา (ปุ่ม 2)" aria-label="ดื่มยามานา">
          <span class="action-qty" id="qty-mp-pot">3</span>
          <span class="action-key">2</span>
          <img src="/assets/items/potions/mp_potion_small.png${v}" class="action-icon" alt="" />
          <span>ยามานา</span>
        </button>
        <button class="action-btn desktop-secondary" data-panel="quests" title="กระดานเควสต์ (Q)" aria-label="เควสต์">
          <span class="action-key">Q</span>
          <img src="/assets/ui/icons/ui_quest.png${v}" class="action-icon" alt="" />
          <span>เควสต์</span>
        </button>
        <button class="action-btn" data-panel="inventory" title="กระเป๋าเก็บของ (I)" aria-label="กระเป๋า">
          <span class="action-key">I</span>
          <img src="/assets/ui/icons/ui_bag.png${v}" class="action-icon" alt="" />
          <span>กระเป๋า</span>
        </button>
        <button class="action-btn desktop-secondary" data-panel="character" title="สถานะ & อุปกรณ์ (C)" aria-label="สถานะ">
          <span class="action-key">C</span>
          <img src="/assets/ui/icons/ui_stats.png${v}" class="action-icon" alt="" />
          <span>สถานะ</span>
        </button>
        <button class="action-btn desktop-secondary" data-panel="map" title="แผนที่โลก (M)" aria-label="แผนที่">
          <span class="action-key">M</span>
          <img src="/assets/ui/icons/ui_map.png${v}" class="action-icon" alt="" />
          <span>แผนที่</span>
        </button>
        <button class="action-btn desktop-secondary" data-panel="party" title="หน้าต่างปาร์ตี้ (P)" aria-label="ปาร์ตี้">
          <span class="action-key">P</span>
          <img src="/assets/ui/icons/ui_party.png${v}" class="action-icon" alt="" />
          <span>ปาร์ตี้</span>
        </button>
        <button class="action-btn desktop-secondary" data-panel="settings" title="ตั้งค่าระบบและตัวละคร" aria-label="ตั้งค่า">
          <img src="/assets/ui/icons/ui_settings.png${v}" class="action-icon" alt="" />
          <span>ตั้งค่า</span>
        </button>
        <button class="action-btn mobile-only" data-panel="menu" title="เมนูเพิ่มเติม" aria-label="เมนูเพิ่มเติม">
          ${uiIcon('menu')}
          <span>เมนู</span>
        </button>
      </div>

      <!-- Dialogue Box -->
      <div class="retro-panel hud-dialogue hidden" id="hud-dialogue" role="dialog" aria-label="บทสนทนา"></div>

      <!-- Modal / Mobile Sheet Container -->
      <div class="retro-panel hud-modal hidden" id="hud-modal" role="dialog" aria-modal="true"></div>

      <!-- Floating Hover Item Tooltip -->
      <div class="hud-tooltip hidden" id="hud-tooltip" role="tooltip"></div>

      <!-- Login & Character Selection Overlay -->
      <div class="hud-entry-overlay" id="hud-entry-overlay"></div>
    `;

    this.hpFill = this.root.querySelector('#hud-hp-fill')!;
    this.hpText = this.root.querySelector('#hud-hp-text')!;
    this.mpFill = this.root.querySelector('#hud-mp-fill')!;
    this.mpText = this.root.querySelector('#hud-mp-text')!;
    this.expFill = this.root.querySelector('#hud-exp-fill')!;
    this.expText = this.root.querySelector('#hud-exp-text')!;
    this.levelBadge = this.root.querySelector('#hud-level')!;
    this.playerNameEl = this.root.querySelector('#hud-name')!;
    this.goldEl = this.root.querySelector('#hud-gold')!;
    this.zoneLabelEl = this.root.querySelector('#hud-zone-label')!;
    this.zoneBadgeEl = this.root.querySelector('#hud-zone-badge')!;
    this.coordsEl = this.root.querySelector('#hud-coords')!;
    this.minimapCanvas = this.root.querySelector('#minimap-canvas')!;
    this.chatLogEl = this.root.querySelector('#hud-chat-log')!;
    this.chatInputEl = this.root.querySelector('#hud-chat-input')!;
    this.dialogueEl = this.root.querySelector('#hud-dialogue')!;
    this.modalEl = this.root.querySelector('#hud-modal')!;
    this.bossBarEl = this.root.querySelector('#hud-boss-bar')!;
    this.toastStackEl = this.root.querySelector('#hud-toast-stack')!;
    this.tooltipEl = this.root.querySelector('#hud-tooltip')!;
    this.emoteTrayEl = this.root.querySelector('#hud-emote-tray')!;
    this.sitBtn = this.root.querySelector('#hud-sit-btn')!;
    this.hpPotionBtn = this.root.querySelector('#hud-hp-pot-btn')!;
    this.mpPotionBtn = this.root.querySelector('#hud-mp-pot-btn')!;
    this.hpPotionQtyEl = this.root.querySelector('#qty-hp-pot')!;
    this.mpPotionQtyEl = this.root.querySelector('#qty-mp-pot')!;
    this.entryOverlayEl = this.root.querySelector('#hud-entry-overlay')!;
    this.questTrackerEl = this.root.querySelector('#hud-quest-tracker')!;

    this.bindEvents();
    if (!window.localStorage.getItem('bond_world_online_save_v1')) {
      this.openEntryOverlay();
    } else {
      this.hideEntryOverlay();
    }
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === 'attack') this.actions.onAttack();
        if (action === 'interact') this.actions.onInteract();
        if (action === 'sit') this.actions.onToggleSit();
        if (action === 'quick-1') this.actions.onUseQuickSlot?.(1);
        if (action === 'quick-2') this.actions.onUseQuickSlot?.(2);
      });
    });

    this.root.querySelector('#hud-emote-toggle')?.addEventListener('click', () => {
      this.emoteTrayEl.classList.toggle('hidden');
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.actions.onTriggerEmote(btn.dataset.emote as EmoteType);
        this.emoteTrayEl.classList.add('hidden');
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const panel = btn.dataset.panel as Exclude<HudPanel, null>;
        this.togglePanel(panel);
      });
    });

    this.minimapCanvas.addEventListener('click', () => {
      this.togglePanel('map');
    });

    const chatEl = this.root.querySelector('#hud-chat') as HTMLElement | null;
    this.root.querySelector('#hud-mobile-chat-btn')?.addEventListener('click', () => {
      chatEl?.classList.toggle('mobile-open');
    });
    this.root.querySelector('#hud-chat-close-btn')?.addEventListener('click', () => {
      chatEl?.classList.remove('mobile-open');
    });

    const chatForm = this.root.querySelector('#hud-chat-form') as HTMLFormElement;
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.chatInputEl.value.trim();
      if (text) {
        this.actions.onSendChat(text);
        this.chatInputEl.value = '';
      }
      this.chatInputEl.blur();
    });

    this.chatInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.chatInputEl.blur();
        chatEl?.classList.remove('mobile-open');
      }
    });
  }

  public setAuthUser(name: string | null, email: string | null): void {
    this.authUserName = name;
    this.authUserEmail = email;
    if (!this.entryOverlayEl.classList.contains('hidden')) {
      this.openEntryOverlay();
    }
    if (this.activePanel === 'settings') {
      this.renderActiveModal();
    }
  }

  public updateSocialState(social: OnlineSocialState): void {
    this.socialState = social;
    if (this.activePanel === 'party') {
      this.renderActiveModal();
    }
  }

  public hideEntryOverlay(): void {
    this.entryOverlayEl.classList.add('hidden');
  }

  public openEntryOverlay(): void {
    const v = '?v=7';
    const currentName = this.latestPlayer?.name ?? 'Bond';
    const currentLv = this.latestPlayer?.level ?? 1;
    const chosenJob = JOB_CLASSES[this.selectedJobClass] ?? JOB_CLASSES.swordsman;

    this.entryOverlayEl.classList.remove('hidden');
    this.entryOverlayEl.innerHTML = `
      <div class="retro-panel entry-card">
        <img src="/assets/ui/canva/canva_emblem_crest.png${v}" class="entry-emblem" alt="BOND WORLD ONLINE" />
        <div class="entry-title">BOND WORLD ONLINE</div>
        <div class="entry-subtitle">
          <span class="entry-realm-dot"></span>
          <span>${this.authUserName ? `PostgreSQL Cloud (${this.authUserName})` : 'RO-Style 6 อาชีพ · 6 สเตตัส · PostgreSQL Auto-Save'}</span>
        </div>
        <img src="/assets/ui/canva/canva_header_ornament.png${v}" class="modal-divider" alt="" />

        <div class="entry-hero-box">
          <div class="entry-portrait-lg">
            <img src="${chosenJob.portraitUrl}" class="hud-portrait-img" alt="${chosenJob.nameTh}" />
            <img src="/assets/ui/canva/canva_portrait_frame.png${v}" class="hud-portrait-frame" alt="" />
          </div>
          <div class="entry-hero-fields">
            <label class="entry-field-label" for="entry-hero-name">ชื่อผู้กล้า (Base Lv.${currentLv})</label>
            <input id="entry-hero-name" class="entry-name-input" type="text" maxlength="16" value="${currentName}" placeholder="ตั้งชื่อตัวละคร..." />
            <div class="entry-field-label" style="color:${chosenJob.accentColor};font-weight:700">
              ${chosenJob.nameTh} (${chosenJob.nameEn}) · ${chosenJob.roleTh}
            </div>
            <div class="entry-field-label" style="font-size:11px">${chosenJob.buildGuideTh}</div>
          </div>
        </div>

        <div class="ro-job-grid">
          ${JOB_CLASS_LIST.map(
            (job) => `
              <button type="button" class="entry-class-btn ${this.selectedJobClass === job.id ? 'selected' : ''}" data-entry-job="${job.id}">
                <img src="${job.portraitUrl}" class="ro-job-thumb" alt="${job.nameTh}" />
                <span style="font-weight:700;color:${job.accentColor}">${job.nameTh}</span>
                <span style="font-size:10px;color:var(--bond-text-secondary)">${job.nameEn}</span>
              </button>
            `
          ).join('')}
        </div>

        <div style="display:flex;gap:8px;width:100%">
          ${
            this.authUserName
              ? `<button type="button" class="retro-btn" id="entry-load-btn" style="flex:1;padding:8px">${uiIcon('cloud')} โหลดเซฟ PostgreSQL</button>`
              : `<button type="button" class="retro-btn" id="entry-google-btn" style="flex:1;padding:8px;border-color:var(--bond-teal);color:var(--bond-teal)">${uiIcon('lock')} เข้าสู่ระบบ Google (Cloud Save)</button>`
          }
          <button type="button" class="retro-btn" id="entry-local-load-btn" style="padding:8px">${uiIcon('save')} โหลดเซฟ</button>
        </div>

        <button type="button" class="entry-cta" id="entry-start-btn">เข้าสู่โลกในฐานะ ${chosenJob.nameTh} ▶</button>
      </div>
    `;

    this.entryOverlayEl.querySelectorAll<HTMLButtonElement>('[data-entry-job]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedJobClass = btn.dataset.entryJob as JobClassId;
        const input = this.entryOverlayEl.querySelector('#entry-hero-name') as HTMLInputElement | null;
        if (input && input.value.trim() && this.latestPlayer) {
          this.latestPlayer.name = input.value.trim();
        }
        this.openEntryOverlay();
      });
    });

    this.entryOverlayEl.querySelector('#entry-google-btn')?.addEventListener('click', () => {
      void this.actions.onSignInGoogle?.();
    });

    const loadAndEnter = async () => {
      await this.actions.onLoadGame?.();
      this.entryOverlayEl.classList.add('hidden');
    };
    this.entryOverlayEl.querySelector('#entry-load-btn')?.addEventListener('click', () => {
      void loadAndEnter();
    });
    this.entryOverlayEl.querySelector('#entry-local-load-btn')?.addEventListener('click', () => {
      void loadAndEnter();
    });

    const enterWorld = () => {
      const input = this.entryOverlayEl.querySelector('#entry-hero-name') as HTMLInputElement | null;
      const chosenName = input?.value.trim() || currentName;
      this.actions.onChangeJobClass?.(this.selectedJobClass, true);
      this.actions.onRenameHero(chosenName);
      this.entryOverlayEl.classList.add('hidden');
      this.showToast(`ยินดีต้อนรับ ${chosenName} (${chosenJob.nameTh}) สู่บอนด์เฮเวน!`);
    };

    this.entryOverlayEl.querySelector('#entry-start-btn')?.addEventListener('click', enterWorld);
    this.entryOverlayEl.querySelector('#entry-hero-name')?.addEventListener('keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Enter') {
        ev.preventDefault();
        enterWorld();
      }
    });
  }

  public showToast(text: string, variant: 'default' | 'loot' | 'quest' = 'default'): void {
    const el = document.createElement('div');
    el.className = `hud-toast ${variant}`;
    el.textContent = text;
    this.toastStackEl.appendChild(el);
    while (this.toastStackEl.children.length > 3) {
      this.toastStackEl.removeChild(this.toastStackEl.firstChild!);
    }
    window.setTimeout(() => {
      el.remove();
    }, 2800);
  }

  public focusChat(): void {
    this.chatInputEl.focus();
  }

  public setWorldMap(map: BuiltWorldMap): void {
    this.worldMap = map;
    const base = document.createElement('canvas');
    base.width = map.width;
    base.height = map.height;
    const ctx = base.getContext('2d')!;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        ctx.fillStyle = TILE_MINIMAP_COLORS[map.tiles[y][x]] ?? '#4f8f45';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    this.minimapBaseCanvas = base;
    this.drawMinimap();
  }

  public updatePlayer(
    state: PlayerState,
    zoneName: string,
    zoneCode: string,
    safeZone: boolean,
    monsterBlips: Array<{ x: number; y: number; isBoss?: boolean }> = [],
    activeBoss: ActiveBossHudInfo | null = null,
    selectedTarget: TargetHudInfo | null = null,
    isSitting = false
  ): void {
    this.latestPlayer = state;
    this.latestZone = { name: zoneName, code: zoneCode, safe: safeZone };
    this.monsterBlips = monsterBlips;

    this.sitBtn.classList.toggle('active', isSitting);

    const jobDef = JOB_CLASSES[state.jobClass] ?? JOB_CLASSES.swordsman;
    const portraitImg = this.root.querySelector<HTMLImageElement>('.hud-player-card .hud-portrait-img');
    if (portraitImg && !portraitImg.src.endsWith(jobDef.portraitUrl)) {
      portraitImg.src = jobDef.portraitUrl;
    }

    this.playerNameEl.textContent = `${state.name} · ${jobDef.nameTh}`;
    this.levelBadge.textContent = `Lv.${state.level}`;
    this.goldEl.textContent = `${state.gold} G`;

    const hpPct = Math.max(0, Math.min(100, (state.hp / state.stats.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (state.mp / state.stats.maxMp) * 100));
    const expPct = Math.max(0, Math.min(100, (state.exp / state.expToNext) * 100));

    this.hpFill.style.width = `${hpPct}%`;
    this.hpText.textContent = `HP ${state.hp} / ${state.stats.maxHp}`;
    this.mpFill.style.width = `${mpPct}%`;
    this.mpText.textContent = `MP ${state.mp} / ${state.stats.maxMp}`;
    this.expFill.style.width = `${expPct}%`;
    this.expText.textContent = `EXP ${state.exp} / ${state.expToNext}`;

    this.zoneLabelEl.textContent = `${zoneCode}: ${zoneName}`;
    this.zoneBadgeEl.textContent = safeZone ? 'ปลอดภัย' : 'ต่อสู้';
    this.zoneBadgeEl.className = `zone-badge ${safeZone ? 'safe' : 'combat'}`;

    const tx = Math.floor(state.x / TILE_SIZE);
    const ty = Math.floor(state.y / TILE_SIZE);
    this.coordsEl.textContent = `พิกัด X: ${tx}  Y: ${ty}`;

    const hpPotCount = state.inventory
      .filter((i) => i.itemId === 'hp_potion_small')
      .reduce((acc, i) => acc + i.quantity, 0);
    const mpPotCount = state.inventory
      .filter((i) => i.itemId === 'mp_potion_small')
      .reduce((acc, i) => acc + i.quantity, 0);
    this.hpPotionQtyEl.textContent = String(hpPotCount);
    this.mpPotionQtyEl.textContent = String(mpPotCount);
    this.hpPotionBtn.disabled = hpPotCount <= 0;
    this.mpPotionBtn.disabled = mpPotCount <= 0;

    if (activeBoss) {
      const pct = Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100));
      this.bossBarEl.classList.remove('hidden');
      this.bossBarEl.innerHTML = `
        <div class="boss-title">
          <span>${activeBoss.isBoss ? `${uiIcon('crown')} บอส` : '◆ มินิบอส'}: ${activeBoss.name}</span>
          <span>Lv.${activeBoss.level}</span>
        </div>
        <div class="boss-bar-track">
          <div class="boss-bar-fill ${activeBoss.isBoss ? '' : 'miniboss'}" style="width:${pct}%"></div>
          <div class="bar-text">${activeBoss.hp} / ${activeBoss.maxHp}</div>
        </div>
      `;
    } else if (selectedTarget) {
      const pct = Math.max(0, Math.min(100, (selectedTarget.hp / selectedTarget.maxHp) * 100));
      this.bossBarEl.classList.remove('hidden');
      this.bossBarEl.innerHTML = `
        <div class="boss-title">
          <span>${uiIcon('sword')} เป้าหมาย: ${selectedTarget.name}</span>
          <span>Lv.${selectedTarget.level}</span>
        </div>
        <div class="boss-bar-track">
          <div class="boss-bar-fill" style="width:${pct}%"></div>
          <div class="bar-text">${selectedTarget.hp} / ${selectedTarget.maxHp}</div>
        </div>
      `;
    } else {
      this.bossBarEl.classList.add('hidden');
    }

    this.drawMinimap();
    this.renderQuestTracker(state);

    if (this.activePanel && this.activePanel !== 'settings') {
      const nextHash = this.computeModalHash();
      if (nextHash !== this.lastModalHash) {
        this.renderActiveModal();
      }
    }
  }

  private renderQuestTracker(p: PlayerState): void {
    const active = QUEST_CATALOG.filter((q) => {
      const st = QuestSystem.getQuestState(p, q.id);
      return st === 'in_progress' || st === 'completed';
    }).slice(0, 2);

    if (active.length === 0) {
      this.questTrackerEl.innerHTML = `
        <div class="tracker-header">${uiIcon('scroll')} THE LOST CHRONICLES</div>
        <div class="tracker-item">กด <b>[Q]</b> เปิดสมุดเควสต์ หรือคุยกับ NPC เพื่อเริ่มภารกิจ</div>
      `;
      return;
    }

    this.questTrackerEl.innerHTML = `
      <div class="tracker-header">${uiIcon('scroll')} เควสต์ที่กำลังติดตาม</div>
      ${active
        .map((q) => {
          const st = QuestSystem.getQuestState(p, q.id);
          const prog = QuestSystem.getQuestProgress(p, q.id);
          const done = st === 'completed';
          return `
            <div class="tracker-item ${done ? 'ready' : ''}">
              <div class="tracker-title">${done ? uiIcon('check') + ' ' : ''}${q.title}</div>
              <div class="tracker-prog">${done ? 'พร้อมรับรางวัล! กด [Q]' : `${q.objective.targetName}: ${prog}/${q.objective.required}`}</div>
            </div>
          `;
        })
        .join('')}
    `;
  }

  private computeModalHash(): string {
    if (!this.latestPlayer || !this.activePanel) return '';
    const p = this.latestPlayer;
    return JSON.stringify({
      panel: this.activePanel,
      tab: this.characterTab,
      qtab: this.questTab,
      sel: this.selectedInvUid,
      name: p.name,
      job: p.jobClass,
      lv: p.level,
      jlv: p.jobLevel,
      hp: p.hp,
      mp: p.mp,
      gold: p.gold,
      ap: p.attributePoints,
      attrs: p.attributes,
      stats: p.stats,
      eq: p.equipment,
      inv: p.inventory,
      bank: p.bank,
      quests: p.quests,
      zones: p.discoveredZones,
      zone: this.latestZone.code,
    });
  }

  private drawMinimap(): void {
    if (!this.worldMap || !this.minimapBaseCanvas) return;
    const ctx = this.minimapCanvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.minimapCanvas.width, this.minimapCanvas.height);
    ctx.drawImage(
      this.minimapBaseCanvas,
      0,
      0,
      this.minimapCanvas.width,
      this.minimapCanvas.height
    );

    const worldW = this.worldMap.width * TILE_SIZE;
    const worldH = this.worldMap.height * TILE_SIZE;

    for (const mob of this.monsterBlips) {
      const mx = (mob.x / worldW) * this.minimapCanvas.width;
      const my = (mob.y / worldH) * this.minimapCanvas.height;
      ctx.fillStyle = mob.isBoss ? '#d58cff' : '#ff4d5a';
      const sz = mob.isBoss ? 4 : 2;
      ctx.fillRect(mx - sz / 2, my - sz / 2, sz, sz);
    }

    if (this.latestPlayer) {
      const px = (this.latestPlayer.x / worldW) * this.minimapCanvas.width;
      const py = (this.latestPlayer.y / worldH) * this.minimapCanvas.height;
      ctx.fillStyle = '#101522';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = '#ffe94d';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  public addChatMessage(msg: ChatMessage): void {
    const line = document.createElement('div');
    line.className = `chat-line ${msg.channel}`;
    line.textContent = `[${msg.sender}] ${msg.text}`;
    this.chatLogEl.appendChild(line);
    while (this.chatLogEl.children.length > 45) {
      this.chatLogEl.removeChild(this.chatLogEl.firstChild!);
    }
    this.chatLogEl.scrollTop = this.chatLogEl.scrollHeight;

    // Trigger dramatic toast notifications for key RPG milestones
    if (msg.sender === 'เลเวลอัพ') {
      this.showToast(`${msg.text}`, 'default');
    } else if (msg.channel === 'quest' && msg.text.includes('สำเร็จ')) {
      this.showToast(`${msg.text}`, 'quest');
    } else if (msg.sender === 'TREASURE' || msg.sender === 'ปราบบอสสำเร็จ') {
      this.showToast(`${msg.text}`, 'loot');
    }
  }

  public openDialogue(interactable: WorldInteractable): void {
    this.activeDialogue = { interactable, page: 0 };
    this.renderDialogue();
  }

  public advanceDialogue(): boolean {
    if (!this.activeDialogue) return false;
    if (
      this.activeDialogue.page <
      this.activeDialogue.interactable.dialogue.length - 1
    ) {
      this.activeDialogue.page += 1;
      this.renderDialogue();
    } else {
      this.activeDialogue = null;
      this.dialogueEl.classList.add('hidden');
      this.actions.onDialogueClosed();
    }
    return true;
  }

  private renderDialogue(): void {
    if (!this.activeDialogue) {
      this.dialogueEl.classList.add('hidden');
      return;
    }
    const { interactable, page } = this.activeDialogue;
    const text = interactable.dialogue[page] ?? '';
    const isLast = page >= interactable.dialogue.length - 1;
    const roleTh = interactable.role ? ROLE_LABELS_TH[interactable.role] ?? interactable.role : '';
    const roleTag = roleTh ? ` <${roleTh}>` : '';

    this.dialogueEl.classList.remove('hidden');
    this.dialogueEl.innerHTML = `
      <div class="dialogue-speaker">${interactable.name}${roleTag}</div>
      <img src="/assets/ui/canva/canva_header_ornament.png?v=7" class="modal-divider" alt="" />
      <div class="dialogue-text">${text}</div>
      <div class="dialogue-actions">
        <button class="retro-btn" id="dialogue-next-btn">${isLast ? 'ปิด [E]' : 'ถัดไป ▶ [E]'}</button>
      </div>
    `;

    this.dialogueEl
      .querySelector('#dialogue-next-btn')!
      .addEventListener('click', () => {
        this.advanceDialogue();
      });
  }

  public togglePanel(panel: Exclude<HudPanel, null>): void {
    this.hideTooltip();
    this.activePanel = this.activePanel === panel ? null : panel;
    this.lastModalHash = '';
    this.root.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.panel === this.activePanel);
    });
    this.renderActiveModal();
  }

  public closeModal(): void {
    this.hideTooltip();
    this.activePanel = null;
    this.lastModalHash = '';
    this.root.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach((btn) => {
      btn.classList.remove('active');
    });
    this.modalEl.classList.add('hidden');
  }

  private showItemTooltip(def: ItemDefinition, e: MouseEvent): void {
    const color = RARITY_COLORS[def.rarity];
    const bonusLines: string[] = [];
    if (def.bonuses) {
      if (def.bonuses.attack) bonusLines.push(`+${def.bonuses.attack} พลังโจมตี`);
      if (def.bonuses.defense) bonusLines.push(`+${def.bonuses.defense} พลังป้องกัน`);
      if (def.bonuses.maxHp) bonusLines.push(`+${def.bonuses.maxHp} พลังชีวิตสูงสุด`);
      if (def.bonuses.maxMp) bonusLines.push(`+${def.bonuses.maxMp} มานาสูงสุด`);
      if (def.bonuses.speed) bonusLines.push(`+${def.bonuses.speed} ความเร็วเดิน`);
      if (def.bonuses.critRate) bonusLines.push(`+${Math.round(def.bonuses.critRate * 100)}% คริติคอล`);
      if (def.bonuses.strength) bonusLines.push(`+${def.bonuses.strength} STR`);
      if (def.bonuses.agility) bonusLines.push(`+${def.bonuses.agility} AGI`);
      if (def.bonuses.intelligence) bonusLines.push(`+${def.bonuses.intelligence} INT`);
    }
    if (def.healHp) bonusLines.push(`ฟื้นฟู +${def.healHp} HP ทันที`);
    if (def.healMp) bonusLines.push(`ฟื้นฟู +${def.healMp} MP ทันที`);

    this.tooltipEl.style.borderColor = color;
    this.tooltipEl.innerHTML = `
      <div class="tooltip-title" style="color:${color}">${def.name}</div>
      <div class="tooltip-rarity" style="color:${color}">ระดับ: ${RARITY_LABELS_TH[def.rarity]}${def.requiredLevel ? ` · ต้องการ Lv.${def.requiredLevel}` : ''}</div>
      ${bonusLines.length > 0 ? `<div class="tooltip-stats">${bonusLines.join('<br/>')}</div>` : ''}
      <div class="tooltip-desc">${def.description}</div>
      <div class="tooltip-price">มูลค่า: ${def.value} G</div>
    `;
    this.tooltipEl.classList.remove('hidden');
    this.positionTooltip(e);
  }

  private positionTooltip(e: MouseEvent): void {
    const pad = 14;
    let left = e.clientX + pad;
    let top = e.clientY + pad;
    const rect = this.tooltipEl.getBoundingClientRect();
    if (left + rect.width > window.innerWidth - 8) {
      left = e.clientX - rect.width - pad;
    }
    if (top + rect.height > window.innerHeight - 8) {
      top = e.clientY - rect.height - pad;
    }
    this.tooltipEl.style.left = `${Math.max(8, left)}px`;
    this.tooltipEl.style.top = `${Math.max(8, top)}px`;
  }

  private hideTooltip(): void {
    this.tooltipEl.classList.add('hidden');
  }

  private renderActiveModal(): void {
    if (!this.activePanel || !this.latestPlayer) {
      this.modalEl.classList.add('hidden');
      this.modalEl.classList.remove('modal-fullscreen-mobile', 'modal-wide');
      return;
    }

    this.lastModalHash = this.computeModalHash();
    this.modalEl.classList.remove('hidden');
    this.modalEl.classList.toggle('modal-fullscreen-mobile', this.activePanel === 'map');
    this.modalEl.classList.toggle(
      'modal-wide',
      this.activePanel === 'inventory' || this.activePanel === 'character'
    );
    const p = this.latestPlayer;
    const divider = `<img src="/assets/ui/canva/canva_header_ornament.png?v=7" class="modal-divider" alt="" />`;

    if (this.activePanel === 'character') {
      const jobDef = JOB_CLASSES[p.jobClass] ?? JOB_CLASSES.swordsman;
      const jobBonus = getJobBonusAttributes(p.jobClass ?? 'swordsman', p.jobLevel ?? 1);
      const slots: EquipmentSlot[] = ['weapon', 'armor', 'helmet', 'boots', 'accessory'];
      const eqHtml = slots
        .map((slot) => {
          const item = p.equipment[slot];
          const def = item ? ITEMS_BY_ID[item.itemId] : null;
          const color = def ? RARITY_COLORS[def.rarity] : 'var(--bond-text-muted)';
          return `
            <div class="stat-row" ${def ? `data-tooltip-item="${def.id}"` : ''}>
              <div style="display:flex;align-items:center;gap:8px">
                ${def ? `<img src="${getItemIconUrl(def)}" class="pixel-icon" alt="${def.name}" />` : `<div class="pixel-icon"></div>`}
                <div>
                  <div style="font-size:11px;color:var(--bond-text-secondary)">${SLOT_LABELS_TH[slot]}</div>
                  <div style="color:${color};font-weight:600">${def ? def.name : 'ว่าง'}</div>
                </div>
              </div>
              ${
                def && this.actions.onUnequipSlot
                  ? `<button class="retro-btn" data-unequip="${slot}" style="padding:4px 10px;font-size:11px">ถอดออก</button>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      const attrKeys: AttributeKey[] = [
        'strength',
        'agility',
        'vitality',
        'intelligence',
        'dexterity',
        'luck',
      ];
      const attrRowsHtml = attrKeys
        .map((key) => {
          const meta = ATTRIBUTE_META[key];
          const val = p.attributes[key] ?? 5;
          const bonus = jobBonus[key] ?? 0;
          const cost = getAttributeUpgradeCost(val);
          const canAfford = p.attributePoints >= cost;
          const isRec = jobDef.recommendedStats.includes(key);
          return `
            <div class="ro-stat-row ${isRec ? 'recommended' : ''}">
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:5px">
                  <span style="font-family:var(--bond-font-pixel);font-size:10px;color:${isRec ? 'var(--bond-gold-bright)' : 'var(--bond-text-primary)'}">${meta.code}</span>
                  <span style="font-size:12px;color:var(--bond-text-secondary)">${meta.nameTh}</span>
                  ${isRec ? `<span class="ro-rec-pill">แนะนำ</span>` : ''}
                </div>
                <div style="font-size:11px;color:var(--bond-text-muted)">${meta.effectTh}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                <span style="font-weight:700;font-variant-numeric:tabular-nums">
                  ${val}${bonus > 0 ? `<span style="color:var(--bond-teal)">+${bonus}</span>` : ''}
                </span>
                <button class="retro-btn" data-attr="${key}" ${canAfford ? '' : 'disabled'} style="min-width:54px;padding:4px 8px;font-size:11px" title="ใช้ ${cost} แต้ม">
                  + (${cost})
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      const statusBody = `
        <div class="ro-hero-banner">
          <img src="${jobDef.portraitUrl}" class="pixel-icon" style="width:52px;height:52px" alt="${jobDef.nameTh}" />
          <div style="flex:1;min-width:0">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-weight:700;color:${jobDef.accentColor}">${jobDef.nameTh} (${jobDef.nameEn})</span>
              <span style="font-size:11px;color:var(--bond-gold-bright)">Base Lv.${p.level} · Job Lv.${p.jobLevel ?? 1}</span>
            </div>
            <div style="font-size:12px;color:var(--bond-text-secondary);margin-top:2px">${jobDef.buildGuideTh}</div>
          </div>
        </div>
        <div class="modal-two-col">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-size:12px;font-weight:700;color:var(--bond-gold-bright)">แต้มสเตตัสคงเหลือ: ${p.attributePoints}</span>
              ${this.actions.onResetAttributes ? `<button class="retro-btn" id="ro-reset-stats-btn" style="padding:3px 8px;font-size:11px">รีสเตตัส</button>` : ''}
            </div>
            <div class="region-list">${attrRowsHtml}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--bond-text-secondary);margin-bottom:6px">ค่าพลังรวม (Derived Stats)</div>
            <div class="stat-grid" style="margin-bottom:8px">
              <div class="stat-row"><span>HP</span><span>${p.hp}/${p.stats.maxHp}</span></div>
              <div class="stat-row"><span>SP/MP</span><span>${p.mp}/${p.stats.maxMp}</span></div>
              <div class="stat-row"><span>ATK</span><span>${p.stats.attack}</span></div>
              <div class="stat-row"><span>MATK</span><span>${p.stats.magicAttack ?? p.stats.attack}</span></div>
              <div class="stat-row"><span>DEF</span><span>${p.stats.defense}</span></div>
              <div class="stat-row"><span>MDEF</span><span>${p.stats.magicDefense ?? p.stats.defense}</span></div>
              <div class="stat-row"><span>HIT</span><span>${p.stats.hit ?? 100}</span></div>
              <div class="stat-row"><span>FLEE</span><span>${p.stats.flee ?? 80}</span></div>
              <div class="stat-row"><span>CRIT</span><span>${Math.round(p.stats.critRate * 100)}%</span></div>
              <div class="stat-row"><span>ASPD</span><span>${p.stats.aspd ?? 156}</span></div>
            </div>
            <div style="font-size:11px;color:var(--bond-text-secondary);background:var(--bond-bg-0);border:1px solid var(--bond-border-subtle);border-radius:4px;padding:8px">
              <div style="font-weight:700;color:var(--bond-gold-bright);margin-bottom:3px">สกิลประจำสาย ${jobDef.nameEn}</div>
              ${jobDef.signatureSkills.map((sk) => `<div>• <strong>${sk.name}</strong>: ${sk.descTh}</div>`).join('')}
            </div>
          </div>
        </div>
      `;

      const jobSwitchHtml = `
        <div style="font-size:12px;color:var(--bond-text-secondary);margin-bottom:8px">
          เลือกเปลี่ยนสายอาชีพได้ทันที (ชุด ตัวละคร 48×48, อาวุธ, โบนัสสเตตัส และระยะโจมตีจะเปลี่ยนตามอาชีพ)
        </div>
        <div class="region-list">
          ${JOB_CLASS_LIST.map((j) => {
            const isCurr = j.id === p.jobClass;
            return `
              <div class="region-row ${isCurr ? 'current' : ''}">
                <div style="display:flex;align-items:center;gap:10px">
                  <img src="${j.portraitUrl}" class="pixel-icon" style="width:44px;height:44px" alt="${j.nameTh}" />
                  <div>
                    <div style="font-weight:700;color:${j.accentColor}">${j.nameTh} (${j.nameEn}) · ${j.roleTh}</div>
                    <div style="font-size:11px;color:var(--bond-text-secondary)">${j.buildGuideTh}</div>
                  </div>
                </div>
                ${
                  isCurr
                    ? `<span style="color:var(--bond-success);font-weight:700">อาชีพปัจจุบัน</span>`
                    : `<button class="retro-btn" data-switch-job="${j.id}">เปลี่ยนอาชีพ</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
      `;

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>สถานะ & สายอาชีพ — ${p.name} (${jobDef.nameTh} Lv.${p.level})</span>
          <button class="modal-close" id="modal-close-btn" aria-label="ปิดหน้าต่าง">X</button>
        </div>
        ${divider}
        <div class="modal-tabs">
          <button class="retro-btn ${this.characterTab === 'status' ? 'active-tab' : ''}" data-char-tab="status">สเตตัส 6 ค่า</button>
          <button class="retro-btn ${this.characterTab === 'job' ? 'active-tab' : ''}" data-char-tab="job">เปลี่ยนสายอาชีพ (6)</button>
          <button class="retro-btn ${this.characterTab === 'equipment' ? 'active-tab' : ''}" data-char-tab="equipment">อุปกรณ์สวมใส่</button>
        </div>
        ${
          this.characterTab === 'status'
            ? statusBody
            : this.characterTab === 'job'
              ? jobSwitchHtml
              : `<div class="region-list">${eqHtml}</div>`
        }
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-char-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.characterTab = btn.dataset.charTab as 'status' | 'equipment' | 'job';
          this.renderActiveModal();
        });
      });

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-attr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.actions.onSpendAttribute?.(btn.dataset.attr as AttributeKey);
        });
      });

      this.modalEl.querySelector('#ro-reset-stats-btn')?.addEventListener('click', () => {
        this.actions.onResetAttributes?.();
      });

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-switch-job]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.actions.onChangeJobClass?.(btn.dataset.switchJob as JobClassId, false);
          this.characterTab = 'status';
          this.renderActiveModal();
        });
      });

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.actions.onUnequipSlot?.(btn.dataset.unequip as EquipmentSlot);
        });
      });
    } else if (this.activePanel === 'inventory') {
      // Ensure selected item still exists or auto-select first slot
      if (
        !this.selectedInvUid ||
        !p.inventory.some((i) => i.uid === this.selectedInvUid)
      ) {
        this.selectedInvUid = p.inventory[0]?.uid ?? null;
      }

      const slotsHtml = Array.from({ length: 24 }, (_, idx) => {
        const inst = p.inventory[idx];
        if (!inst) {
          return `<div class="inv-slot empty"></div>`;
        }
        const def = ITEMS_BY_ID[inst.itemId];
        if (!def) return `<div class="inv-slot empty"></div>`;
        const color = RARITY_COLORS[def.rarity];
        const isSel = inst.uid === this.selectedInvUid;
        return `
          <div class="inv-slot filled ${isSel ? 'selected' : ''}"
               style="border-color:${color}"
               data-select-inv="${inst.uid}"
               data-tooltip-item="${def.id}"
               role="button"
               tabindex="0"
               aria-label="${def.name} (${RARITY_LABELS_TH[def.rarity]})">
            <span class="inv-slot-tier" style="color:${color}">${RARITY_TIER_CODE[def.rarity]}</span>
            <img src="${getItemIconUrl(def)}" alt="${def.name}" />
            ${inst.quantity > 1 ? `<span class="inv-slot-qty">${inst.quantity}</span>` : ''}
          </div>
        `;
      }).join('');

      const selInst = p.inventory.find((i) => i.uid === this.selectedInvUid);
      const selDef = selInst ? ITEMS_BY_ID[selInst.itemId] : null;
      const detailHtml =
        selInst && selDef
          ? `
            <div class="inv-detail-bar">
              <div style="display:flex;align-items:center;gap:9px;flex:1;min-width:180px">
                <img src="${getItemIconUrl(selDef)}" class="pixel-icon" alt="${selDef.name}" />
                <div>
                  <div style="color:${RARITY_COLORS[selDef.rarity]};font-size:12px;font-weight:700">${selDef.name} x${selInst.quantity}</div>
                  <div style="font-size:10px;color:#9cb0d1">${selDef.description}</div>
                </div>
              </div>
              <div style="display:flex;gap:6px">
                ${selDef.category === 'potion' ? `<button class="retro-btn" data-use="${selInst.uid}">ใช้</button>` : ''}
                ${selDef.equipSlot ? `<button class="retro-btn" data-equip="${selInst.uid}">สวมใส่</button>` : ''}
                <button class="retro-btn" data-drop="${selInst.uid}" style="border-color:#b84955">ทิ้ง</button>
              </div>
            </div>
          `
          : `<div class="inv-detail-bar" style="color:#9cb0d1;font-size:11px">กระเป๋าว่างเปล่า ล่ามอนสเตอร์หรือเปิดหีบสมบัติเพื่อเก็บไอเทม!</div>`;

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>กระเป๋าเก็บของ (${p.inventory.length}/24) — ${p.gold} G</span>
          <div style="display:flex;gap:6px">
            ${this.actions.onSortInventory ? `<button class="retro-btn" id="inv-sort-btn" style="padding:2px 8px;font-size:10px">เรียงของ</button>` : ''}
            <button class="modal-close" id="modal-close-btn">X</button>
          </div>
        </div>
        ${divider}
        <div class="inv-slot-grid">${slotsHtml}</div>
        ${detailHtml}
      `;

      this.modalEl.querySelector('#inv-sort-btn')?.addEventListener('click', () => {
        this.actions.onSortInventory?.();
      });
      this.modalEl.querySelectorAll<HTMLElement>('[data-select-inv]').forEach((slotEl) => {
        slotEl.addEventListener('click', () => {
          this.selectedInvUid = slotEl.dataset.selectInv!;
          this.renderActiveModal();
        });
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-use]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onUseItem?.(btn.dataset.use!));
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onEquipItem?.(btn.dataset.equip!));
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-drop]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onDropItem?.(btn.dataset.drop!));
      });
    } else if (this.activePanel === 'quests') {
      const activeRows = QUEST_CATALOG.filter(
        (q) => QuestSystem.getQuestState(p, q.id) !== 'claimed'
      )
        .map((q) => {
          const qState = QuestSystem.getQuestState(p, q.id);
          const progress = QuestSystem.getQuestProgress(p, q.id);
          const rewardItem = q.rewardItemId ? ITEMS_BY_ID[q.rewardItemId]?.name : null;
          let actionHtml = '';
          if (qState === 'not_started') {
            actionHtml = `<button class="retro-btn" data-accept-quest="${q.id}">รับเควสต์</button>`;
          } else if (qState === 'in_progress') {
            actionHtml = `<span style="color:#ffe38a">${progress}/${q.objective.required}</span>`;
          } else if (qState === 'completed') {
            actionHtml = `<button class="retro-btn" data-claim-quest="${q.id}" style="border-color:#6ef29c;color:#6ef29c">รับรางวัล!</button>`;
          }
          return `
            <div class="region-row" style="flex-direction:column;align-items:stretch;gap:4px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:#ffe9a8;font-weight:700">${q.title} <span style="color:#9cb0d1;font-size:10px">(แนะนำ Lv.${q.recommendedLevel})</span></span>
                ${actionHtml}
              </div>
              <div style="font-size:11px;color:#c2d1eb;line-height:1.45">${q.description}</div>
              <div style="font-size:10px;color:#7ce8ff">รางวัล: +${q.rewardExp} EXP, +${q.rewardGold} G${rewardItem ? `, ${rewardItem}` : ''}</div>
            </div>
          `;
        })
        .join('');

      const chroniclesRows = STORY_REGIONS.map((reg) => {
        const chain = MAIN_QUEST_CHAINS.find((c) => c.chapter === reg.chapter);
        const count = chain?.questCodes.length ?? 0;
        const unlocked = p.discoveredZones.includes(reg.legacyZoneId);
        return `
          <div class="region-row ${unlocked ? 'current' : ''}" style="flex-direction:column;align-items:stretch;gap:3px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="color:#ffe9a8;font-weight:700">${reg.titleTh} — ${reg.mainStoryTitle}</span>
              <span style="font-size:10px;color:${unlocked ? '#6ef29c' : '#9cb0d1'}">Lv.${reg.recommendedLevel[0]}–${reg.recommendedLevel[1]} · ${count} เควสต์</span>
            </div>
            <div style="font-size:10px;color:#7ce8ff">คริสตัล: ${reg.crystalName} · บอสประจำบท: ${reg.bossName}</div>
          </div>
        `;
      }).join('');

      const historyList = QUEST_CATALOG.filter(
        (q) => QuestSystem.getQuestState(p, q.id) === 'claimed'
      );
      const historyRows =
        historyList.length === 0
          ? `<div class="region-row" style="color:#9cb0d1">ยังไม่มีเควสต์ที่สำเร็จสมบูรณ์ — เริ่มรับเควสต์ในแท็บแรกได้เลย!</div>`
          : historyList
              .map(
                (q) => `
                <div class="region-row">
                  <span style="color:var(--bond-success)">${uiIcon('check')} ${q.title}</span>
                  <span style="font-size:10px;color:#ffe38a">+${q.rewardExp} EXP · +${q.rewardGold} G</span>
                </div>
              `
              )
              .join('');

      const loreRows = [
        ...STORY_LORE_ENTRIES.map(
          (l) => `
            <div class="region-row" style="flex-direction:column;align-items:stretch;gap:3px">
              <div style="color:#ffe9a8;font-weight:700">${uiIcon('book')} บทที่ ${l.chapter}: ${l.title}</div>
              <div style="font-size:11px;color:#c2d1eb;line-height:1.45">${l.summary}</div>
            </div>
          `
        ),
        ...EXPLORATION_DISCOVERY_POINTS.slice(0, 4).map(
          (d) => `
            <div class="region-row" style="flex-direction:column;align-items:stretch;gap:3px;border-color:#5a468c">
              <div style="color:#d59bff;font-weight:700">${uiIcon('spark')} เบาะแสปริศนา: ${d.name}</div>
              <div style="font-size:10px;color:#c2d1eb">${d.clueText}</div>
            </div>
          `
        ),
      ].join('');

      const bodyHtml =
        this.questTab === 'active'
          ? activeRows || `<div class="region-row" style="color:#6ef29c">คุณทำเควสต์พื้นที่นี้ครบหมดแล้ว!</div>`
          : this.questTab === 'chronicles'
            ? chroniclesRows
            : this.questTab === 'history'
              ? historyRows
              : loreRows;

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>สมุดเควสต์ & THE LOST CHRONICLES (${ALL_STORY_QUESTS.length} เควสต์)</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div class="modal-tabs" style="flex-wrap:wrap">
          <button class="retro-btn ${this.questTab === 'active' ? 'active-tab' : ''}" data-quest-tab="active">เควสต์กำลังทำ</button>
          <button class="retro-btn ${this.questTab === 'chronicles' ? 'active-tab' : ''}" data-quest-tab="chronicles">ตำนาน 6 บท</button>
          <button class="retro-btn ${this.questTab === 'history' ? 'active-tab' : ''}" data-quest-tab="history">ประวัติ (${historyList.length})</button>
          <button class="retro-btn ${this.questTab === 'lore' ? 'active-tab' : ''}" data-quest-tab="lore">บันทึกตำนาน</button>
        </div>
        <div class="region-list">${bodyHtml}</div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-quest-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.questTab = btn.dataset.questTab as 'active' | 'chronicles' | 'history' | 'lore';
          this.renderActiveModal();
        });
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-accept-quest]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onAcceptQuest?.(btn.dataset.acceptQuest!));
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-claim-quest]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onClaimQuest?.(btn.dataset.claimQuest!));
      });
    } else if (this.activePanel === 'shop') {
      const buyRows = MERCHANT_SHOP_ITEMS.map((itemId) => {
        const def = ITEMS_BY_ID[itemId];
        if (!def) return '';
        const color = RARITY_COLORS[def.rarity];
        return `
          <div class="region-row" data-tooltip-item="${def.id}">
            <div style="display:flex;align-items:center;gap:8px">
              <img src="${getItemIconUrl(def)}" class="pixel-icon" alt="${def.name}" />
              <div>
                <div style="color:${color};font-weight:700">${def.name}</div>
                <div style="font-size:10px;color:#9cb0d1">${def.description}</div>
              </div>
            </div>
            <button class="retro-btn" data-buy="${itemId}">ซื้อ ${def.value} G</button>
          </div>
        `;
      }).join('');

      const sellRows =
        p.inventory.length === 0
          ? `<div style="font-size:11px;color:#9cb0d1">ไม่มีไอเทมในกระเป๋าสำหรับขาย</div>`
          : p.inventory
              .map((inst) => {
                const def = ITEMS_BY_ID[inst.itemId];
                if (!def) return '';
                const sellPrice = Math.max(1, Math.floor(def.value * 0.6));
                return `
                  <div class="region-row" data-tooltip-item="${def.id}">
                    <div style="display:flex;align-items:center;gap:8px">
                      <img src="${getItemIconUrl(def)}" class="pixel-icon" alt="${def.name}" />
                      <span>${def.name} x${inst.quantity}</span>
                    </div>
                    <button class="retro-btn" data-sell="${inst.uid}">ขาย +${sellPrice} G</button>
                  </div>
                `;
              })
              .join('');

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>ร้านค้าของมาร่า — ${p.gold} G</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div style="font-size:11px;color:#ffe38a;margin-bottom:6px">ซื้อยาและอุปกรณ์</div>
        <div class="region-list" style="margin-bottom:12px">${buyRows}</div>
        <div style="font-size:11px;color:#ffe38a;margin-bottom:6px">ขายไอเทมจากกระเป๋า</div>
        <div class="region-list">${sellRows}</div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onBuyItem?.(btn.dataset.buy!));
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onSellItem?.(btn.dataset.sell!));
      });
    } else if (this.activePanel === 'blacksmith') {
      const recipeRows = BLACKSMITH_RECIPES.map((r) => {
        const out = ITEMS_BY_ID[r.resultItemId];
        if (!out) return '';
        const color = RARITY_COLORS[out.rarity];
        const matsText = r.materials
          .map((m) => {
            const owned = p.inventory
              .filter((i) => i.itemId === m.itemId)
              .reduce((s, i) => s + i.quantity, 0);
            const mDef = ITEMS_BY_ID[m.itemId];
            return `${mDef?.name ?? m.itemId} (${owned}/${m.quantity})`;
          })
          .join(', ');
        return `
          <div class="region-row" data-tooltip-item="${out.id}">
            <div style="display:flex;align-items:center;gap:8px">
              <img src="${getItemIconUrl(out)}" class="pixel-icon" alt="${out.name}" />
              <div>
                <div style="color:${color};font-weight:700">${out.name}</div>
                <div style="font-size:10px;color:#9cb0d1">ต้องใช้: ${r.goldCost} G + ${matsText}</div>
              </div>
            </div>
            <button class="retro-btn" data-craft="${r.id}">ตีสร้าง</button>
          </div>
        `;
      }).join('');

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>โรงตีเหล็กของโทริน — ${p.gold} G</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div class="region-list">${recipeRows}</div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-craft]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onCraftRecipe?.(btn.dataset.craft!));
      });
    } else if (this.activePanel === 'bank') {
      const bankRows =
        p.bank.length === 0
          ? `<div style="font-size:11px;color:#9cb0d1">คลังธนาคารยังว่างเปล่า</div>`
          : p.bank
              .map((inst) => {
                const def = ITEMS_BY_ID[inst.itemId];
                if (!def) return '';
                return `
                  <div class="region-row" data-tooltip-item="${def.id}">
                    <div style="display:flex;align-items:center;gap:8px">
                      <img src="${getItemIconUrl(def)}" class="pixel-icon" alt="${def.name}" />
                      <span style="color:${RARITY_COLORS[def.rarity]}">${def.name} x${inst.quantity}</span>
                    </div>
                    <button class="retro-btn" data-withdraw="${inst.uid}">ถอนออก</button>
                  </div>
                `;
              })
              .join('');

      const bagRows =
        p.inventory.length === 0
          ? `<div style="font-size:11px;color:#9cb0d1">ไม่มีไอเทมในกระเป๋าให้ฝาก</div>`
          : p.inventory
              .map((inst) => {
                const def = ITEMS_BY_ID[inst.itemId];
                if (!def) return '';
                return `
                  <div class="region-row" data-tooltip-item="${def.id}">
                    <div style="display:flex;align-items:center;gap:8px">
                      <img src="${getItemIconUrl(def)}" class="pixel-icon" alt="${def.name}" />
                      <span style="color:${RARITY_COLORS[def.rarity]}">${def.name} x${inst.quantity}</span>
                    </div>
                    <button class="retro-btn" data-deposit="${inst.uid}">ฝากเก็บ</button>
                  </div>
                `;
              })
              .join('');

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>คลังธนาคารบอนด์เฮเวน (${p.bank.length}/36)</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div style="font-size:11px;color:#ffe38a;margin-bottom:6px">ไอเทมที่ฝากไว้ในคลัง</div>
        <div class="region-list" style="margin-bottom:12px">${bankRows}</div>
        <div style="font-size:11px;color:#ffe38a;margin-bottom:6px">ฝากไอเทมจากกระเป๋า</div>
        <div class="region-list">${bagRows}</div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-withdraw]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onWithdrawBank?.(btn.dataset.withdraw!));
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-deposit]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onDepositBank?.(btn.dataset.deposit!));
      });
    } else if (this.activePanel === 'map') {
      const rows = PLANNED_WORLD_REGIONS.map((r) => {
        const isCurrent = this.latestZone.code.startsWith(r.code);
        return `
          <div class="region-row ${isCurrent ? 'current' : ''}">
            <div>
              <div style="color:${isCurrent ? 'var(--bond-gold-bright)' : 'var(--bond-text-primary)'};font-weight:700">${r.code}: ${r.name}</div>
              <div style="font-size:12px;color:var(--bond-text-secondary)">ระดับแนะนำ ${r.level}</div>
            </div>
            ${
              isCurrent
                ? `<span style="color:var(--bond-success);font-weight:700">อยู่ที่นี่</span>`
                : `<button class="retro-btn" data-travel="${r.id}">วาร์ปไป</button>`
            }
          </div>
        `;
      }).join('');

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>แผนที่โลก — ครบทั้ง 6 ดินแดน</span>
          <button class="modal-close" id="modal-close-btn" aria-label="ปิดแผนที่">X</button>
        </div>
        ${divider}
        <div class="map-legend" aria-label="สัญลักษณ์แผนที่">
          <span class="map-legend-item"><span class="legend-marker" style="background:#f1d28a"></span>ผู้เล่น</span>
          <span class="map-legend-item"><span class="legend-marker" style="background:#55c5bd"></span>ปาร์ตี้/เพื่อน</span>
          <span class="map-legend-item"><span class="legend-marker" style="background:#8f83df"></span>เควสต์/NPC</span>
          <span class="map-legend-item"><span class="legend-marker" style="background:#70b879"></span>เขตปลอดภัย</span>
          <span class="map-legend-item"><span class="legend-marker" style="background:#e05252"></span>มอนสเตอร์/บอส</span>
        </div>
        <div class="region-list">${rows}</div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-travel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.actions.onFastTravel?.(btn.dataset.travel!);
          this.closeModal();
        });
      });
    } else if (this.activePanel === 'menu') {
      const v = '?v=6';
      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>เมนูหลัก — ${p.name} (Lv.${p.level})</span>
          <button class="modal-close" id="modal-close-btn" aria-label="ปิดเมนู">X</button>
        </div>
        ${divider}
        <div class="mobile-menu-grid">
          <button class="mobile-menu-tile" data-open-panel="character">
            <img src="/assets/ui/icons/ui_stats.png${v}" alt="" />
            <span>สถานะ & อุปกรณ์</span>
          </button>
          <button class="mobile-menu-tile" data-open-panel="quests">
            <img src="/assets/ui/icons/ui_quest.png${v}" alt="" />
            <span>เควสต์</span>
          </button>
          <button class="mobile-menu-tile" data-open-panel="map">
            <img src="/assets/ui/icons/ui_map.png${v}" alt="" />
            <span>แผนที่โลก</span>
          </button>
          <button class="mobile-menu-tile" data-open-panel="party">
            <img src="/assets/ui/icons/ui_party.png${v}" alt="" />
            <span>ปาร์ตี้ & กิลด์</span>
          </button>
          <button class="mobile-menu-tile" data-menu-action="sit">
            <img src="/assets/ui/icons/ui_sit.png${v}" alt="" />
            <span>นั่งพัก</span>
          </button>
          <button class="mobile-menu-tile" data-menu-action="emote">
            <img src="/assets/ui/icons/ui_emote.png${v}" alt="" />
            <span>ท่าทาง</span>
          </button>
          <button class="mobile-menu-tile" data-menu-action="chat">
            ${uiIcon('chat')}
            <span>แชทโลก</span>
          </button>
          <button class="mobile-menu-tile" data-open-panel="settings">
            <img src="/assets/ui/icons/ui_settings.png${v}" alt="" />
            <span>ตั้งค่า & เซฟ</span>
          </button>
        </div>
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-open-panel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activePanel = btn.dataset.openPanel as Exclude<HudPanel, null>;
          this.renderActiveModal();
        });
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-menu-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.menuAction;
          this.closeModal();
          if (act === 'sit') this.actions.onToggleSit();
          if (act === 'emote') this.emoteTrayEl.classList.toggle('hidden');
          if (act === 'chat') this.root.querySelector('#hud-chat')?.classList.add('mobile-open');
        });
      });
    } else if (this.activePanel === 'party') {
      const social = this.socialState;
      const selfSnap = social.players.find((pl) => pl.id === social.selfId);
      const myParty = selfSnap?.partyId
        ? social.parties.find((pt) => pt.id === selfSnap.partyId)
        : null;
      const myGuild = selfSnap?.guildId
        ? social.guilds.find((g) => g.id === selfSnap.guildId)
        : null;

      let bodyHtml = '';

      if (this.socialTab === 'party') {
        const partyMembers = myParty
          ? social.players.filter((pl) => myParty.memberIds.includes(pl.id))
          : [];
        const memberRows =
          partyMembers.length > 0
            ? partyMembers
                .map((m) => {
                  const pct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                  const isLeader = myParty?.leaderId === m.id;
                  return `
                    <div class="region-row current" style="flex-direction:column;align-items:stretch;gap:5px">
                      <div style="display:flex;justify-content:space-between;font-size:11px">
                        <span style="color:#ffe38a;font-weight:700">${isLeader ? uiIcon('crown') + ' ' : ''}${m.guildTag ? `[${m.guildTag}] ` : ''}${m.name}</span>
                        <span>Lv.${m.level} · ${m.zoneId}</span>
                      </div>
                      <div class="bar-row bar-hp"><div class="bar-fill" style="width:${pct}%"></div><div class="bar-text">HP ${m.hp}/${m.maxHp}</div></div>
                    </div>
                  `;
                })
                .join('')
            : `<div class="region-row" style="color:#9cb0d1">ยังไม่ได้อยู่ปาร์ตี้ — สร้างปาร์ตี้ใหม่หรือใส่รหัสปาร์ตี้เพื่อแชร์โบนัส +25% EXP และแชท /p!</div>`;

        const openParties = social.parties
          .filter((pt) => pt.id !== myParty?.id && pt.memberIds.length < 5)
          .map(
            (pt) => `
              <div class="region-row">
                <span>ปาร์ตี้ <b>${pt.code}</b> (${pt.memberIds.length}/5 คน)</span>
                <button class="retro-btn" data-join-party="${pt.id}">เข้าร่วม</button>
              </div>
            `
          )
          .join('');

        bodyHtml = `
          <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
            ${
              myParty
                ? `<span style="color:#6ef29c;font-size:11px;align-self:center">รหัสปาร์ตี้: <b>${myParty.code}</b> (${myParty.memberIds.length}/5)</span>
                   <button class="retro-btn" id="party-leave-btn" style="border-color:#ff7885;color:#ff99a2">ออกจากปาร์ตี้</button>`
                : `<button class="retro-btn" id="party-create-btn" style="border-color:#6ef29c;color:#6ef29c">+ สร้างปาร์ตี้</button>
                   <input id="party-code-input" class="setting-input" style="width:110px" placeholder="รหัส P-XXXX" />
                   <button class="retro-btn" id="party-join-code-btn">เข้าด้วยรหัส</button>`
            }
          </div>
          <div class="region-list" style="margin-bottom:8px">${memberRows}</div>
          ${openParties ? `<div style="font-size:10px;color:#ffe38a;margin-bottom:4px">ปาร์ตี้ที่กำลังเปิดรับ</div><div class="region-list">${openParties}</div>` : ''}
        `;
      } else if (this.socialTab === 'guild') {
        const guildMembers = myGuild
          ? social.players.filter((pl) => myGuild.memberIds.includes(pl.id))
          : [];
        const otherGuilds = social.guilds
          .filter((g) => g.id !== myGuild?.id)
          .map(
            (g) => `
              <div class="region-row">
                <span><b style="color:#ffe38a">[${g.tag}]</b> ${g.name} (${g.memberIds.length} คน)</span>
                <button class="retro-btn" data-join-guild="${g.id}">เข้าร่วมกิลด์</button>
              </div>
            `
          )
          .join('');

        bodyHtml = myGuild
          ? `
            <div class="region-row current" style="margin-bottom:8px">
              <div>
                <div style="color:#ffe38a;font-weight:700">[${myGuild.tag}] ${myGuild.name}</div>
                <div style="font-size:10px;color:#9cb0d1">สมาชิกออนไลน์: ${guildMembers.length} คน · พิมพ์ <b>/g ข้อความ</b> เพื่อแชทกิลด์</div>
              </div>
              <button class="retro-btn" id="guild-leave-btn" style="border-color:#ff7885;color:#ff99a2">ออกกิลด์</button>
            </div>
            <div class="region-list">
              ${guildMembers.map((m) => `<div class="region-row"><span>${myGuild.leaderId === m.id ? uiIcon('crown') + ' ' : ''}${m.name}</span><span>Lv.${m.level}</span></div>`).join('')}
            </div>
          `
          : `
            <div class="region-row" style="flex-direction:column;align-items:stretch;gap:6px;margin-bottom:8px">
              <div style="font-size:11px;color:#ffe38a;font-weight:700">ก่อตั้งกิลด์ใหม่</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <input id="guild-name-input" class="setting-input" style="flex:1;min-width:130px" maxlength="20" placeholder="ชื่อกิลด์..." />
                <input id="guild-tag-input" class="setting-input" style="width:82px" maxlength="5" placeholder="TAG" />
                <button class="retro-btn" id="guild-create-btn" style="border-color:#6ef29c;color:#6ef29c">สร้างกิลด์</button>
              </div>
            </div>
            <div style="font-size:10px;color:#ffe38a;margin-bottom:4px">กิลด์ที่เปิดรับสมาชิก (${social.guilds.length})</div>
            <div class="region-list">${otherGuilds || `<div class="region-row" style="color:#9cb0d1">ยังไม่มีกิลด์ในเซิร์ฟเวอร์ — สร้างกิลด์แรกได้เลย!</div>`}</div>
          `;
      } else {
        const pvpOn = Boolean(selfSnap?.pvpEnabled);
        const lbRows =
          social.pvpLeaderboard.length === 0
            ? `<div class="region-row" style="color:#9cb0d1">ยังไม่มีสถิติ PVP — เปิดโหมด PVP แล้วออกไปประลองนอกเมืองได้เลย!</div>`
            : social.pvpLeaderboard
                .map(
                  (e, idx) => `
                    <div class="region-row">
                      <span>#${idx + 1} ${e.guildTag ? `[${e.guildTag}] ` : ''}<b style="color:#ffe38a">${e.name}</b></span>
                      <span style="color:#ff808b">${uiIcon('sword')} ${e.kills} ชนะ / ${e.deaths} แพ้</span>
                    </div>
                  `
                )
                .join('');

        const onlineRows = social.players
          .map(
            (pl) => `
              <div class="region-row">
                <span>${pl.guildTag ? `[${pl.guildTag}] ` : ''}${pl.name} ${pl.id === social.selfId ? '(คุณ)' : ''}</span>
                <span style="font-size:10px;color:${pl.pvpEnabled ? '#ff808b' : '#9cb0d1'}">Lv.${pl.level} ${pl.pvpEnabled ? '· PVP' : ''}</span>
              </div>
            `
          )
          .join('');

        bodyHtml = `
          <div class="region-row ${pvpOn ? 'current' : ''}" style="margin-bottom:8px">
            <div>
              <div style="color:${pvpOn ? '#ff808b' : '#ffe38a'};font-weight:700">โหมดประลอง PVP: ${pvpOn ? 'เปิดอยู่' : 'ปิดอยู่'}</div>
              <div style="font-size:10px;color:#9cb0d1">ฟันดาบ [Space] ใส่ผู้เล่นที่เปิด PVP นอกเขตปลอดภัย</div>
            </div>
            <button class="retro-btn" id="pvp-toggle-btn" style="border-color:${pvpOn ? 'var(--bond-success)' : 'var(--bond-danger)'}">${pvpOn ? 'ปิด PVP' : `${uiIcon('sword')} เปิด PVP`}</button>
          </div>
          <div style="font-size:10px;color:#ffe38a;margin-bottom:4px">อันดับ PVP Leaderboard</div>
          <div class="region-list" style="margin-bottom:8px">${lbRows}</div>
          <div style="font-size:10px;color:#7ce8ff;margin-bottom:4px">ผู้เล่นออนไลน์ในเซิร์ฟเวอร์ (${social.onlineCount} คน)</div>
          <div class="region-list">${onlineRows}</div>
        `;
      }

      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>สังคมออนไลน์ · ${social.connected ? `<span class="status-dot online"></span> ออนไลน์ (${social.onlineCount} คน)` : '<span class="status-dot connecting"></span> กำลังเชื่อมต่อ...'}</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div class="modal-tabs">
          <button class="retro-btn ${this.socialTab === 'party' ? 'active-tab' : ''}" data-social-tab="party">ปาร์ตี้</button>
          <button class="retro-btn ${this.socialTab === 'guild' ? 'active-tab' : ''}" data-social-tab="guild">กิลด์</button>
          <button class="retro-btn ${this.socialTab === 'pvp' ? 'active-tab' : ''}" data-social-tab="pvp">${uiIcon('sword')} PVP & ออนไลน์</button>
        </div>
        ${bodyHtml}
      `;

      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-social-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.socialTab = btn.dataset.socialTab as 'party' | 'guild' | 'pvp';
          this.renderActiveModal();
        });
      });
      this.modalEl.querySelector('#party-create-btn')?.addEventListener('click', () => this.actions.onCreateParty?.());
      this.modalEl.querySelector('#party-leave-btn')?.addEventListener('click', () => this.actions.onLeaveParty?.());
      this.modalEl.querySelector('#party-join-code-btn')?.addEventListener('click', () => {
        const inp = this.modalEl.querySelector('#party-code-input') as HTMLInputElement | null;
        if (inp?.value.trim()) this.actions.onJoinParty?.(inp.value.trim());
      });
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-join-party]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onJoinParty?.(btn.dataset.joinParty!));
      });
      this.modalEl.querySelector('#guild-create-btn')?.addEventListener('click', () => {
        const n = (this.modalEl.querySelector('#guild-name-input') as HTMLInputElement | null)?.value.trim() || '';
        const t = (this.modalEl.querySelector('#guild-tag-input') as HTMLInputElement | null)?.value.trim() || '';
        if (n && t) this.actions.onCreateGuild?.(n, t);
      });
      this.modalEl.querySelector('#guild-leave-btn')?.addEventListener('click', () => this.actions.onLeaveGuild?.());
      this.modalEl.querySelectorAll<HTMLButtonElement>('[data-join-guild]').forEach((btn) => {
        btn.addEventListener('click', () => this.actions.onJoinGuild?.(btn.dataset.joinGuild!));
      });
      this.modalEl.querySelector('#pvp-toggle-btn')?.addEventListener('click', () => {
        const pvpOn = Boolean(selfSnap?.pvpEnabled);
        this.actions.onTogglePvp?.(!pvpOn);
      });
    } else if (this.activePanel === 'settings') {
      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>ตั้งค่าระบบ & ตัวละคร</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div class="region-list">
          <div class="setting-row">
            <span>ชื่อตัวละคร</span>
            <div style="display:flex;gap:6px">
              <input id="set-hero-name" class="setting-input" type="text" maxlength="16" value="${p.name}" />
              <button class="retro-btn" id="set-rename-btn">บันทึก</button>
            </div>
          </div>
          <div class="setting-row">
            <span>เสียงเอฟเฟกต์ (SFX)</span>
            <button class="retro-btn" id="set-mute-btn">${this.isMuted ? 'ปิดเสียงอยู่ (กดเพื่อเปิด)' : 'เปิดเสียงอยู่ (กดเพื่อปิด)'}</button>
          </div>
          <div class="setting-row">
            <span>ระดับเสียง (${Math.round(this.currentVolume * 100)}%)</span>
            <input id="set-vol-range" class="setting-range" type="range" min="0" max="100" value="${Math.round(this.currentVolume * 100)}" />
          </div>
          <div class="setting-row">
            <span>ระยะซูมกล้อง (${this.currentZoom.toFixed(1)}x)</span>
            <input id="set-zoom-range" class="setting-range" type="range" min="12" max="20" value="${Math.round(this.currentZoom * 10)}" />
          </div>
          <div class="setting-row">
            <span>บัญชี PostgreSQL Cloud Save</span>
            <div style="display:flex;gap:6px;align-items:center">
              ${
                this.authUserName
                  ? `<span style="font-size:10px;color:#6ef29c">${this.authUserEmail || this.authUserName}</span><button class="retro-btn" id="set-signout-btn">ออกระบบ</button>`
                  : `<button class="retro-btn" id="set-signin-btn" style="border-color:#5cd6ff;color:#9eeeff">เข้าสู่ระบบ Google</button>`
              }
            </div>
          </div>
          <div class="setting-row">
            <span>บันทึก / โหลดเกม (Auto-Save ทุก 30 วิ)</span>
            <div style="display:flex;gap:6px">
              <button class="retro-btn" id="set-save-btn" style="border-color:#6ef29c;color:#6ef29c">${uiIcon('save')} บันทึกเกม</button>
              <button class="retro-btn" id="set-load-btn">${uiIcon('cloud')} โหลดเซฟ</button>
            </div>
          </div>
          <div class="setting-row">
            <span>หน้าล็อกอิน & เลือกตัวละคร</span>
            <button class="retro-btn" id="set-entry-btn">เปิดหน้าเลือกตัวละคร</button>
          </div>
        </div>
      `;

      this.modalEl.querySelector('#set-signin-btn')?.addEventListener('click', () => {
        void this.actions.onSignInGoogle?.();
      });
      this.modalEl.querySelector('#set-signout-btn')?.addEventListener('click', () => {
        void this.actions.onSignOutGoogle?.();
      });
      this.modalEl.querySelector('#set-save-btn')?.addEventListener('click', () => {
        void this.actions.onSaveGame?.();
      });
      this.modalEl.querySelector('#set-load-btn')?.addEventListener('click', () => {
        void this.actions.onLoadGame?.();
      });
      this.modalEl.querySelector('#set-entry-btn')?.addEventListener('click', () => {
        this.closeModal();
        this.openEntryOverlay();
      });

      this.modalEl.querySelector('#set-rename-btn')?.addEventListener('click', () => {
        const input = this.modalEl.querySelector('#set-hero-name') as HTMLInputElement;
        const nextName = input.value.trim();
        if (nextName) {
          this.actions.onRenameHero(nextName);
          this.showToast(`เปลี่ยนชื่อตัวละครเป็น "${nextName}" แล้ว!`);
        }
      });

      this.modalEl.querySelector('#set-mute-btn')?.addEventListener('click', () => {
        this.isMuted = this.actions.onToggleMute();
        this.renderActiveModal();
      });

      const volRange = this.modalEl.querySelector('#set-vol-range') as HTMLInputElement;
      volRange?.addEventListener('input', () => {
        this.currentVolume = Number(volRange.value) / 100;
        this.actions.onSetVolume(this.currentVolume);
      });

      const zoomRange = this.modalEl.querySelector('#set-zoom-range') as HTMLInputElement;
      zoomRange?.addEventListener('input', () => {
        this.currentZoom = Number(zoomRange.value) / 10;
        this.actions.onSetCameraZoom(this.currentZoom);
      });
    } else if (this.activePanel === 'skills') {
      this.modalEl.innerHTML = `
        <div class="modal-header">
          <span>สกิลและการควบคุม</span>
          <button class="modal-close" id="modal-close-btn">X</button>
        </div>
        ${divider}
        <div class="region-list">
          <div class="region-row">
            <div>
              <div style="color:#ffe38a">[SPACE / คลิกมอนสเตอร์] ฟันดาบ</div>
              <div style="font-size:10px;color:#9cb0d1">โจมตีระยะประชิดอย่างรวดเร็ว ไม่เสีย MP</div>
            </div>
            <span style="color:#6ef29c">พร้อมใช้</span>
          </div>
          <div class="region-row">
            <div>
              <div style="color:#7cd4ff">[INS / นั่งพัก] นั่งฟื้นพลัง</div>
              <div style="font-size:10px;color:#9cb0d1">นั่งลงกับพื้นเพื่อฟื้นฟู HP และ MP เร็วขึ้น</div>
            </div>
            <span style="color:#6ef29c">ติดตัว</span>
          </div>
        </div>
      `;
    }

    // Bind live hover item tooltips (PAGE 14)
    this.modalEl.querySelectorAll<HTMLElement>('[data-tooltip-item]').forEach((el) => {
      const def = ITEMS_BY_ID[el.dataset.tooltipItem!];
      if (!def) return;
      el.addEventListener('mouseenter', (ev) => this.showItemTooltip(def, ev));
      el.addEventListener('mousemove', (ev) => this.positionTooltip(ev));
      el.addEventListener('mouseleave', () => this.hideTooltip());
    });

    this.modalEl.querySelector('#modal-close-btn')?.addEventListener('click', () => {
      this.closeModal();
    });
  }
}
