import type {
  BossPhaseDefinition,
  StoryBossDefinition,
  StoryRegionId,
  TimeOfDay,
  WeatherType,
  WorldClockState,
} from '@bond-world/shared';

export interface ActiveBossEncounter {
  bossId: string;
  regionId: StoryRegionId;
  maxHp: number;
  currentHp: number;
  currentPhase: number;
  isEnraged: boolean;
  contributors: Map<string, number>; // characterId -> validated server damage dealt
  startedAt: number;
  defeatedAt?: number;
}

export class QuestWorldState {
  private clock: WorldClockState = {
    dayNumber: 1,
    hour: 10,
    timeOfDay: 'DAY',
    weather: 'CLEAR',
    activeWorldEvents: [],
  };

  private bossDefs = new Map<string, StoryBossDefinition>();
  private activeEncounters = new Map<string, ActiveBossEncounter>();

  public registerBosses(bosses: StoryBossDefinition[]): void {
    for (const b of bosses) {
      this.bossDefs.set(b.id, b);
    }
  }

  public getClock(): WorldClockState {
    return {
      ...this.clock,
      activeWorldEvents: [...this.clock.activeWorldEvents],
    };
  }

  public setTimeOfDay(hour: number): WorldClockState {
    const normalized = ((hour % 24) + 24) % 24;
    this.clock.hour = normalized;
    if (normalized >= 5 && normalized < 8) this.clock.timeOfDay = 'DAWN';
    else if (normalized >= 8 && normalized < 18) this.clock.timeOfDay = 'DAY';
    else if (normalized >= 18 && normalized < 21) this.clock.timeOfDay = 'DUSK';
    else this.clock.timeOfDay = 'NIGHT';
    return this.getClock();
  }

  public advanceHours(delta: number): WorldClockState {
    const nextHour = this.clock.hour + delta;
    if (nextHour >= 24) {
      this.clock.dayNumber += Math.floor(nextHour / 24);
    }
    return this.setTimeOfDay(nextHour);
  }

  public setWeather(weather: WeatherType): WorldClockState {
    this.clock.weather = weather;
    return this.getClock();
  }

  public startWorldEvent(eventCode: string): void {
    if (!this.clock.activeWorldEvents.includes(eventCode)) {
      this.clock.activeWorldEvents.push(eventCode);
    }
  }

  public endWorldEvent(eventCode: string): void {
    this.clock.activeWorldEvents = this.clock.activeWorldEvents.filter((e) => e !== eventCode);
  }

  // ===== Authoritative Boss Encounter State Machine =====

  public startBossEncounter(bossId: string): ActiveBossEncounter {
    const def = this.bossDefs.get(bossId);
    if (!def) {
      throw new Error(`Unknown boss definition: ${bossId}`);
    }
    const encounter: ActiveBossEncounter = {
      bossId: def.id,
      regionId: def.regionId,
      maxHp: def.maxHp,
      currentHp: def.maxHp,
      currentPhase: 1,
      isEnraged: false,
      contributors: new Map(),
      startedAt: Date.now(),
    };
    this.activeEncounters.set(bossId, encounter);
    return encounter;
  }

  public applyServerBossDamage(
    bossId: string,
    characterId: string,
    validatedDamage: number
  ): {
    encounter: ActiveBossEncounter;
    phaseChanged: boolean;
    activePhase: BossPhaseDefinition | undefined;
    defeated: boolean;
  } {
    const def = this.bossDefs.get(bossId);
    if (!def) throw new Error(`Unknown boss: ${bossId}`);
    let enc = this.activeEncounters.get(bossId);
    if (!enc || enc.defeatedAt) {
      enc = this.startBossEncounter(bossId);
    }
    if (validatedDamage <= 0) {
      return {
        encounter: enc,
        phaseChanged: false,
        activePhase: def.phases.find((p) => p.phaseNumber === enc!.currentPhase),
        defeated: false,
      };
    }

    enc.currentHp = Math.max(0, enc.currentHp - validatedDamage);
    enc.contributors.set(characterId, (enc.contributors.get(characterId) ?? 0) + validatedDamage);

    const hpPct = (enc.currentHp / enc.maxHp) * 100;
    let nextPhase = enc.currentPhase;
    for (const p of def.phases) {
      if (hpPct <= p.hpThresholdPct && p.phaseNumber > nextPhase) {
        nextPhase = p.phaseNumber;
      }
    }
    const phaseChanged = nextPhase !== enc.currentPhase;
    enc.currentPhase = nextPhase;

    const activePhase = def.phases.find((p) => p.phaseNumber === enc!.currentPhase);
    if (activePhase?.enrageMultiplier && activePhase.enrageMultiplier > 1) {
      enc.isEnraged = true;
    }

    const defeated = enc.currentHp <= 0;
    if (defeated) {
      enc.defeatedAt = Date.now();
    }

    return { encounter: enc, phaseChanged, activePhase, defeated };
  }

  public getActiveBossEncounter(bossId: string): ActiveBossEncounter | undefined {
    return this.activeEncounters.get(bossId);
  }

  public getBossDefinition(bossId: string): StoryBossDefinition | undefined {
    return this.bossDefs.get(bossId);
  }

  public getAllBossDefinitions(): StoryBossDefinition[] {
    return Array.from(this.bossDefs.values());
  }

  public getTimeOfDay(): TimeOfDay {
    return this.clock.timeOfDay;
  }
}
