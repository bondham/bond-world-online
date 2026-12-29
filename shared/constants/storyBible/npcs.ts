import type { StoryNpcDefinition } from '../../types/questEngine.ts';

// ============================================================================
// 10 STORY NPC DEFINITIONS (6 MAIN STORY NPCS + 4 REGIONAL SUPPORTING NPCS)
// Dynamic dialogue responds to player quest state and persistent story flags.
// ============================================================================

export const STORY_NPCS: StoryNpcDefinition[] = [
  // 1. Elias — The Old Fisherman (Greenfield Village)
  {
    id: 'npc_elias',
    name: 'Elias',
    title: 'The Old Fisherman',
    regionId: 'greenfield_village',
    tileX: 14,
    tileY: 16,
    schedule: {
      DAWN: { tileX: 10, tileY: 18, activity: 'Checking coastal nets at Greenfield Beach' },
      DAY: { tileX: 14, tileY: 16, activity: 'Mending lines by the village square' },
      DUSK: { tileX: 12, tileY: 17, activity: 'Watching the horizon tide' },
      NIGHT: { tileX: 15, tileY: 14, activity: 'Resting near the lantern hearth' },
    },
    defaultDialogue:
      'The tide brought you to Greenfield Beach with nothing but that glowing crystal shard. Keep it close, traveler.',
    dialogueNodes: [
      {
        id: 'elias_after_spared_guardian',
        text: 'Word reached the shore—you purified the Stone Guardian instead of shattering its core. The sea is calmer already.',
        requiredStoryFlag: 'ch1_guardian_purified',
      },
      {
        id: 'elias_after_shattered_guardian',
        text: 'You shattered the Stone Guardian to claim raw power. I hope you know what stirs beneath the waves when ancient stone breaks.',
        requiredStoryFlag: 'ch1_guardian_shattered',
      },
      {
        id: 'elias_offer_awakening',
        text: 'You woke on the shore clutching a fragment of the First Civilization. Speak with me—let us uncover who you truly are.',
        offersQuestCode: 'MAIN_01_01',
      },
    ],
  },

  // 2. Lyra — The Forest Keeper (Whispering Forest)
  {
    id: 'npc_lyra',
    name: 'Lyra',
    title: 'The Forest Keeper',
    regionId: 'whispering_forest',
    tileX: 38,
    tileY: 15,
    schedule: {
      DAY: { tileX: 38, tileY: 15, activity: 'Tending the Whispering Glade wards' },
      NIGHT: { tileX: 45, tileY: 14, activity: 'Listening to the Moon Shrine echoes' },
    },
    defaultDialogue:
      'The trees remember the Great Collapse better than mortals do. Listen closely to the wind.',
    dialogueNodes: [
      {
        id: 'lyra_nature_restored',
        text: 'The Nature Crystal sings once more! Even the moonlit glades bow in gratitude to you, Sixth Watcher.',
        requiredStoryFlag: 'crystal_nature_recovered',
      },
      {
        id: 'lyra_moon_hint',
        text: 'If you carry a Moon Fragment, visit the hidden altar deep in the eastern grove after nightfall.',
        requiredQuestCode: 'MAIN_02_01',
        requiredQuestStatus: 'ACTIVE',
      },
      {
        id: 'lyra_offer_ch2',
        text: 'Blight spreads from the Hollow Ent. If you bear a shard of the old world, help me reclaim the Nature Crystal.',
        offersQuestCode: 'MAIN_02_01',
      },
    ],
  },

  // 3. Brom — The Master Smith (Frostpeak Mountain)
  {
    id: 'npc_brom',
    name: 'Brom',
    title: 'The Master Smith',
    regionId: 'frostpeak_mountain',
    tileX: 78,
    tileY: 16,
    defaultDialogue:
      'Cold iron breaks; soul-forged steel remembers every blow. What brings a lowland traveler to Frostpeak?',
    dialogueNodes: [
      {
        id: 'brom_legacy_done',
        text: 'With my grandfather’s star-steel hammer restored, the Frostpeak forge burns brighter than in five hundred years!',
        requiredStoryFlag: 'side_blacksmith_legacy_complete',
      },
      {
        id: 'brom_offer_ch3',
        text: 'Time itself is frozen inside the upper citadel. Help me break the Chrono Titan’s grip on the Time Crystal.',
        offersQuestCode: 'MAIN_03_01',
      },
    ],
  },

  // 4. Nadia — The Lost Historian (Sunken Desert)
  {
    id: 'npc_nadia',
    name: 'Nadia',
    title: 'The Lost Historian',
    regionId: 'sunken_desert',
    tileX: 56,
    tileY: 52,
    defaultDialogue:
      'Every grain of sand here was once a library pillar of the First Civilization.',
    dialogueNodes: [
      {
        id: 'nadia_shared_truth',
        text: 'You chose to share the First Civilization’s truth with the realm. History will no longer be buried in fear.',
        requiredStoryFlag: 'ch4_archive_shared',
      },
      {
        id: 'nadia_sealed_truth',
        text: 'You sealed the forbidden archives away to protect the living from panic. A heavy burden—perhaps a wise one.',
        requiredStoryFlag: 'ch4_archive_sealed',
      },
      {
        id: 'nadia_offer_ch4',
        text: 'Azhur devours memories beneath the dunes. Help me recover the Memory Crystal before the past is erased forever.',
        offersQuestCode: 'MAIN_04_01',
      },
    ],
  },

  // 5. Nocthar — The Last Guardian (Shadow Kingdom)
  {
    id: 'npc_nocthar',
    name: 'Nocthar',
    title: 'The Last Guardian',
    regionId: 'shadow_kingdom',
    tileX: 20,
    tileY: 66,
    defaultDialogue:
      'Five centuries I have stood vigil over a cracking seal. Do not speak of hope until you have looked into THE VOID.',
    dialogueNodes: [
      {
        id: 'nocthar_allied',
        text: 'So you truly are the Sixth Guardian. Take the Life Crystal—together we ascend to confront ECLIPSE.',
        requiredStoryFlag: 'ch5_nocthar_spared',
      },
      {
        id: 'nocthar_fallen_echo',
        text: '(An umbral echo lingers where Nocthar fell): "Then carry the seal alone... and pray you do not become what you fought."',
        requiredStoryFlag: 'ch5_nocthar_slain',
      },
      {
        id: 'nocthar_offer_ch5',
        text: 'You dare bring a living spark into the Shadow Kingdom? Prove your resolve before the Life Crystal.',
        offersQuestCode: 'MAIN_05_01',
      },
    ],
  },

  // 6. Astra — The Celestial Oracle (Celestial Realm)
  {
    id: 'npc_astra',
    name: 'Astra',
    title: 'The Celestial Oracle',
    regionId: 'celestial_realm',
    tileX: 102,
    tileY: 56,
    defaultDialogue:
      'Beyond the clouds, all five crystals converge—and THE VOID waits behind the Dimension Gate.',
    dialogueNodes: [
      {
        id: 'astra_ending_seal',
        text: 'You restored the Eternal Seal. The world breathes in peace, and the Sixth Guardian’s name shines among the stars.',
        requiredStoryFlag: 'ending_eternal_seal',
      },
      {
        id: 'astra_ending_shatter',
        text: 'You shattered the cycle and unmade ECLIPSE forever. A dawn without cages begins today.',
        requiredStoryFlag: 'ending_unbound_dawn',
      },
      {
        id: 'astra_offer_ch6',
        text: 'The Dimension Crystal trembles. ECLIPSE, The First Silence, awakens—step forward, Sixth Guardian.',
        offersQuestCode: 'MAIN_06_01',
      },
    ],
  },

  // 7. Mira — Greenfield Herbalist (Supporting NPC)
  {
    id: 'npc_mira_herbalist',
    name: 'Mira',
    title: 'Village Herbalist',
    regionId: 'greenfield_village',
    tileX: 18,
    tileY: 16,
    defaultDialogue: 'Fresh dew-herbs and healing tinctures—essential before venturing into the Whispering Forest!',
    dialogueNodes: [
      {
        id: 'mira_offer_side',
        text: 'Wolves have been prowling near the herb terraces. Could you thin their pack and gather silverleaf?',
        offersQuestCode: 'SIDE_01_HERB_HARVEST',
      },
    ],
  },

  // 8. Captain Vance — Expedition Scout (Whispering Forest)
  {
    id: 'npc_captain_vance',
    name: 'Captain Vance',
    title: 'Expedition Scout',
    regionId: 'whispering_forest',
    tileX: 42,
    tileY: 22,
    defaultDialogue: 'Three scout banners vanished past the northern ridge. We leave no comrade behind.',
    dialogueNodes: [
      {
        id: 'vance_offer_exp',
        text: 'My expedition split up near the frost border. Help me trace their trail before winter swallows them.',
        offersQuestCode: 'SIDE_EXP_01',
      },
    ],
  },

  // 9. Kael — The Shadow Orphan (Shadow Kingdom)
  {
    id: 'npc_kael_orphan',
    name: 'Kael',
    title: 'The Orphan of Shadow',
    regionId: 'shadow_kingdom',
    tileX: 14,
    tileY: 59,
    defaultDialogue: 'Don’t be afraid of the dark—only the things that pretend to be light.',
    dialogueNodes: [
      {
        id: 'kael_offer_chain',
        text: 'I found a silver locket with a crest just like your crystal shard. Will you help me find where my family went?',
        offersQuestCode: 'SIDE_ORPHAN_01',
      },
    ],
  },

  // 10. Archivist Solon — Celestial Chronicler (Celestial Realm)
  {
    id: 'npc_archivist_solon',
    name: 'Archivist Solon',
    title: 'Celestial Chronicler',
    regionId: 'celestial_realm',
    tileX: 98,
    tileY: 60,
    defaultDialogue: 'Every choice you made across the six realms is written in starlight upon these tablets.',
    dialogueNodes: [
      {
        id: 'solon_offer_guild',
        text: 'Guilds and parties who stand together against the Void earn eternal honors in the Celestial Archive.',
        offersQuestCode: 'SIDE_15_CELESTIAL_TRIAL',
      },
    ],
  },
];
