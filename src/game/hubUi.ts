import {
  HEROES,
  WIP_HEROES,
  WIP_PORTRAITS,
  CHROMA_PALETTES,
  ROSTER_MILESTONES,
  getHeroPortrait,
  getBiWeeklyGoldenRotation,
  HeroFullDef,
} from './heroes';
import {
  SaveDataV2,
  createDefaultSave,
  encodeSaveBackupCode,
  decodeSaveBackupCode,
} from './saveSystem';
import {AccState, AvatarCharSpec} from './avatarBuilder';
import {createSkinPreviewController, SkinPreviewController} from './skinPreview';

export interface ShopWeaponDef {
  n: string;
  p: number;
  d: number;
  r: number;
  m: number;
  l: number;
  reloadSec?: number;
  sp?: number;
  pl?: number;
  isBolt?: boolean;
  s: string;
}

export interface UiSyncCtx {
  save: (manual?: boolean) => void;
  refreshAllUi: () => void;
  setSkin: () => void;
  applyVisualSettings: () => void;
  equipWeapon: (idx: number) => void;
  openKeybinds: () => void;
  openCrosshair: () => void;
  sfx: (f: number, d: number, t: OscillatorType, v: number) => void;
}

let wipTimer: number | null = null;
let pendingImport: SaveDataV2 | null = null;
let selectedShopWeaponIdx: number | null = null;
let previewHeroId: string | null = null;
let previewSkinIdx: number | null = null;
let skinPreviewCtrl: SkinPreviewController | null = null;

export function pauseShopSkinPreview() {
  skinPreviewCtrl?.setActive(false);
}

export function disposeShopSkinPreview() {
  skinPreviewCtrl?.dispose();
  skinPreviewCtrl = null;
}

function buildPreviewCharSpec(hero: HeroFullDef, skinIdx: number, saveData: SaveDataV2): AvatarCharSpec {
  const sk = hero.skins[skinIdx] || hero.skins[0];
  const ci = saveData.equippedChroma[hero.n] ?? -1;
  const chp = ci >= 0 ? CHROMA_PALETTES[ci] : null;
  const acCol = chp ? chp.ac : sk.ac ?? hero.ac;
  const glCol = chp ? chp.gl : sk.gl ?? acCol;
  return {
    n: hero.n,
    g: hero.g,
    x: hero.x,
    v: hero.v,
    c: sk.c ?? hero.c,
    ac: acCol,
    gl: glCol,
    hair: sk.hair ?? hero.hair,
    pn: sk.pn ?? hero.pn,
    sk: sk.sk ?? hero.sk,
    sl: sk.sl ?? hero.sl,
    mastered: !!saveData.heroMasteredToggle[hero.id],
    skinTier: sk.tier,
    skinId: sk.id,
    chromaId: chp?.id,
  };
}

export function showWipToast(text = 'Work in Progress') {
  const el = document.getElementById('wipToast');
  if (!el) return;
  el.textContent = text;
  if (wipTimer !== null) {
    window.clearTimeout(wipTimer);
    wipTimer = null;
  }
  el.style.display = 'block';
  el.classList.remove('show');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.classList.add('show');
    });
  });
  wipTimer = window.setTimeout(() => {
    el.classList.remove('show');
    wipTimer = window.setTimeout(() => {
      el.style.display = 'none';
      wipTimer = null;
    }, 350);
  }, 1650);
}

export function renderStarterModal(saveData: SaveDataV2, ctx: UiSyncCtx) {
  const modal = document.getElementById('starterModal');
  const grid = document.getElementById('starterGrid');
  if (!modal || !grid) return;

  const starters = HEROES.filter(h => h.isStarter);
  grid.innerHTML = '';
  starters.forEach(hero => {
    const card = document.createElement('div');
    card.className = 'starterCard';
    const hex = '#' + (hero.ac >>> 0).toString(16).padStart(6, '0');
    card.style.borderColor = hex;

    const img = document.createElement('img');
    img.src = getHeroPortrait(hero.n);
    img.alt = hero.n;
    img.style.borderColor = hex;

    const nm = document.createElement('b');
    nm.textContent = hero.n;
    nm.style.color = hex;
    nm.style.fontSize = '10px';

    const role = document.createElement('span');
    role.textContent = hero.title + ' · HP ' + hero.hp;
    role.style.fontSize = '7px';
    role.style.color = '#aab4cc';

    const kit = document.createElement('span');
    kit.textContent = hero.kit.weaponName + ' · ' + hero.kit.skill1Name + ' / ' + hero.kit.ultName;
    kit.style.fontSize = '7px';
    kit.style.color = '#d8e2f0';

    const btn = document.createElement('button');
    btn.className = 'cb play';
    btn.style.fontSize = '8px';
    btn.style.padding = '7px 12px';
    btn.textContent = 'PICK ' + hero.n.toUpperCase();
    btn.onclick = e => {
      e.stopPropagation();
      saveData.starterChosen = true;
      saveData.unlockedHeroes = {[hero.id]: true};
      saveData.selectedHeroId = hero.id;
      if (saveData.nextUnlockTargetHeroId === hero.id) {
        saveData.nextUnlockTargetHeroId = 'void';
      }
      ctx.sfx(760, 0.14, 'triangle', 0.08);
      ctx.save(true);
      modal.style.display = 'none';
      ctx.setSkin();
      ctx.refreshAllUi();
    };

    card.appendChild(img);
    card.appendChild(nm);
    card.appendChild(role);
    card.appendChild(kit);
    card.appendChild(btn);
    grid.appendChild(card);
  });
  modal.style.display = 'block';
}

export function renderShopContent(
  tab: 'w' | 's' | 'c',
  saveData: SaveDataV2,
  weapons: ShopWeaponDef[],
  skinCosts: number[],
  ctx: UiSyncCtx,
  onAfterPurchase: () => void
) {
  const shc = document.getElementById('shc');
  const sd = document.getElementById('sd');
  if (!shc || !sd) return;

  sd.textContent = `🪙 ${saveData.coins} Coins · ◈ ${saveData.credits} Cr · ★ ${saveData.gold} Gold · ✦ ${saveData.dust} Dust`;

  document.querySelectorAll<HTMLElement>('#sh [data-t]').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.t === tab);
  });

  if (tab === 'w') {
    pauseShopSkinPreview();
    if (selectedShopWeaponIdx === null || !weapons[selectedShopWeaponIdx]) {
      selectedShopWeaponIdx = saveData.equippedWeapon || 0;
    }
    const selIdx = selectedShopWeaponIdx;
    const selWpn = weapons[selIdx] || weapons[0];
    const selOwned = !!saveData.ownWeapons[selIdx];
    const selEquipped = saveData.equippedWeapon === selIdx;
    const selMod = saveData.weaponAttachments[selIdx] || 'Standard';
    const selCamo = saveData.weaponCamos[selIdx] || 'Default';
    const selKills = saveData.weaponKills[selIdx] || 0;

    const pellets = selWpn.pl || 1;
    const baseTotalDmg = Math.round(selWpn.d * pellets * 10) / 10;
    const effPerPellet = selMod === 'Heavy Barrel' ? Math.round(selWpn.d * 1.15 * 10) / 10 : selWpn.d;
    const effTotalDmg = Math.round(effPerPellet * pellets * 10) / 10;
    const dmgPct = Math.max(8, Math.min(100, (effTotalDmg / 6.0) * 100));

    const fireRate = 1 / Math.max(0.04, selWpn.r);
    const fireRatePct = Math.max(8, Math.min(100, (fireRate / 16) * 100));

    const reloadSec = selWpn.reloadSec ?? 1.2;
    const reloadPct = Math.max(12, Math.min(100, ((2.25 - reloadSec) / 1.55) * 100));

    const effMag = selMod === 'Extended Mag' ? Math.round(selWpn.m * 1.35) : selWpn.m;
    const effDps = Math.round((effTotalDmg / selWpn.r) * 10) / 10;
    const baseSpread = selWpn.sp || 0;
    const effSpread = selMod === 'Laser Sight' ? baseSpread * 0.5 : baseSpread;
    const spreadTxt = effSpread <= 0.001 ? 'Pinpoint (0.00)' : `${(effSpread * 100).toFixed(1)}%${selMod === 'Laser Sight' ? ' (-50%)' : ''}`;
    const traitTxt =
      selWpn.n === 'Sniper'
        ? '2.5x–5x Scope · 3x Pierce'
        : selWpn.isBolt
          ? '3D Bolt · 2.5x ADS · Pierce'
          : selWpn.pl
            ? `${selWpn.pl} Pellets · Close Burst`
            : selWpn.n === 'SMG'
              ? 'Rapid Close-Quarters'
              : selWpn.n === 'Plasma Pistol'
                ? 'Fast Sidearm Reload'
                : 'Balanced All-Range';

    let cardsHtml = '';
    weapons.forEach((w, i) => {
      const owned = !!saveData.ownWeapons[i];
      const equipped = saveData.equippedWeapon === i;
      const isSel = selIdx === i;
      const wKills = saveData.weaponKills[i] || 0;
      const attach = saveData.weaponAttachments[i] || 'Standard';
      const camo = saveData.weaponCamos[i] || 'Default';
      cardsHtml += `
        <div class="sc${isSel ? ' wpnSelected' : ''}" data-winspect="${i}" style="min-width:190px;cursor:pointer">
          <b>${w.n}</b>
          <span style="color:#6af0ff">${w.s}</span>
          <span style="color:#aab4cc">Kills: ${wKills} · Mod: ${attach} · Camo: ${camo}</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center">
            <button class="cb sm${equipped ? ' on' : ''}" data-w="${i}">${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : 'BUY 🪙' + w.p}</button>
            <button class="cb sm${isSel ? ' on' : ''}" data-winspect="${i}">${isSel ? 'VIEWING' : 'STATS'}</button>
          </div>
          ${owned ? `<button class="cb sm" data-wmod="${i}">CYCLE MOD (🪙30)</button>` : ''}
          ${owned ? `<button class="cb sm" data-wcamo="${i}">CYCLE CAMO (✦20)</button>` : ''}
        </div>
      `;
    });

    const dmgColor = selMod === 'Heavy Barrel' ? '#ffd24a' : '#ff5a4d';
    const breakdownHtml = `
      <aside id="wpnBreakdownPanel" aria-label="Weapon performance breakdown">
        <div class="wpnBdHeader">
          <div>
            <span style="font-size:7px;color:#6af0ff">WEAPON PERFORMANCE BREAKDOWN</span>
            <b class="wpnBdTitle">${selWpn.n}</b>
            <span class="wpnBdSub">${selEquipped ? 'Equipped' : selOwned ? 'Owned' : `Locked · 🪙${selWpn.p}`} · Mod: ${selMod} · Camo: ${selCamo}</span>
          </div>
          <span style="font-size:8px;color:#ffd24a">${selKills} KILLS</span>
        </div>

        <div class="wpnBdStat">
          <div class="wpnBdRowTop">
            <span class="wpnBdLabel">DAMAGE ${pellets > 1 ? `(${pellets} PELLETS)` : ''}</span>
            <span class="wpnBdVal">${effTotalDmg} DMG${selMod === 'Heavy Barrel' ? `<span class="wpnBdDelta">(+15% vs ${baseTotalDmg})</span>` : ''}</span>
          </div>
          <div class="wpnBdTrack"><div class="wpnBdFill" style="width:${dmgPct.toFixed(1)}%;background:${dmgColor}"></div></div>
          <span style="font-size:6px;color:#8f9bb8">PvP Hit: ${Math.round(effTotalDmg * 25)} HP · Headshot: ${Math.round(effTotalDmg * 25 * 1.5)} HP</span>
        </div>

        <div class="wpnBdStat">
          <div class="wpnBdRowTop">
            <span class="wpnBdLabel">FIRE RATE</span>
            <span class="wpnBdVal">${fireRate.toFixed(1)} /s <span style="color:#8f9bb8;font-size:7px">(${Math.round(fireRate * 60)} RPM)</span></span>
          </div>
          <div class="wpnBdTrack"><div class="wpnBdFill" style="width:${fireRatePct.toFixed(1)}%;background:#6af0ff"></div></div>
          <span style="font-size:6px;color:#8f9bb8">Shot Interval: ${selWpn.r.toFixed(3).replace(/0$/, '')}s</span>
        </div>

        <div class="wpnBdStat">
          <div class="wpnBdRowTop">
            <span class="wpnBdLabel">RELOAD SPEED</span>
            <span class="wpnBdVal">${reloadSec.toFixed(2)}s <span style="color:#8f9bb8;font-size:7px">(${reloadSec <= 1.0 ? 'Fast' : reloadSec <= 1.35 ? 'Balanced' : 'Heavy'})</span></span>
          </div>
          <div class="wpnBdTrack"><div class="wpnBdFill" style="width:${reloadPct.toFixed(1)}%;background:#4dff88"></div></div>
        </div>

        <div class="wpnBdMetaGrid">
          <div class="wpnBdMetaItem">
            <span>BURST DPS</span>
            <b>${effDps} / sec</b>
          </div>
          <div class="wpnBdMetaItem">
            <span>MAGAZINE</span>
            <b>${effMag} rounds${selMod === 'Extended Mag' ? ` (+${effMag - selWpn.m})` : ''}</b>
          </div>
          <div class="wpnBdMetaItem">
            <span>SPREAD</span>
            <b>${spreadTxt}</b>
          </div>
          <div class="wpnBdMetaItem">
            <span>SPECIALTY</span>
            <b>${traitTxt}</b>
          </div>
        </div>
      </aside>
    `;

    shc.innerHTML = `<div class="wpnShopWrap"><div class="wpnCardGrid">${cardsHtml}</div>${breakdownHtml}</div>`;

    shc.querySelectorAll<HTMLElement>('[data-winspect]').forEach(el => {
      el.onclick = e => {
        if ((e.target as HTMLElement).closest('button[data-w], button[data-wmod], button[data-wcamo]')) return;
        e.stopPropagation();
        selectedShopWeaponIdx = Number(el.dataset.winspect);
        ctx.sfx(540, 0.04, 'triangle', 0.04);
        renderShopContent(tab, saveData, weapons, skinCosts, ctx, onAfterPurchase);
      };
    });
    shc.querySelectorAll<HTMLButtonElement>('[data-w]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const i = Number(btn.dataset.w);
        selectedShopWeaponIdx = i;
        if (saveData.ownWeapons[i]) {
          ctx.equipWeapon(i);
        } else if (saveData.coins >= weapons[i].p) {
          saveData.coins -= weapons[i].p;
          saveData.ownWeapons[i] = 1;
          ctx.equipWeapon(i);
          ctx.sfx(720, 0.1, 'triangle', 0.08);
        }
        ctx.save(true);
        onAfterPurchase();
      };
    });
    shc.querySelectorAll<HTMLButtonElement>('[data-wmod]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const i = Number(btn.dataset.wmod);
        selectedShopWeaponIdx = i;
        const mods = ['Standard', 'Extended Mag', 'Laser Sight', 'Heavy Barrel'];
        if (saveData.coins >= 30) {
          saveData.coins -= 30;
          const cur = mods.indexOf(saveData.weaponAttachments[i] || 'Standard');
          saveData.weaponAttachments[i] = mods[(cur + 1) % mods.length];
          ctx.sfx(640, 0.08, 'triangle', 0.06);
          ctx.save(true);
          onAfterPurchase();
        }
      };
    });
    shc.querySelectorAll<HTMLButtonElement>('[data-wcamo]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const i = Number(btn.dataset.wcamo);
        selectedShopWeaponIdx = i;
        const camos = ['Default', 'Carbon Fiber', 'Cobalt Pulse', 'Crimson Flame', 'Auric Foil'];
        if (saveData.dust >= 20) {
          saveData.dust -= 20;
          const cur = camos.indexOf(saveData.weaponCamos[i] || 'Default');
          saveData.weaponCamos[i] = camos[(cur + 1) % camos.length];
          ctx.sfx(680, 0.08, 'triangle', 0.06);
          ctx.save(true);
          onAfterPurchase();
        }
      };
    });
    return;
  }

  if (tab === 's') {
    const pvHero = HEROES.find(x => x.id === previewHeroId) || HEROES.find(x => x.id === saveData.selectedHeroId) || HEROES[0];
    previewHeroId = pvHero.id;
    const eqSkinOfPvHero = saveData.equippedSkin[pvHero.n] || 0;
    const pvSi = previewSkinIdx !== null && pvHero.skins[previewSkinIdx] ? previewSkinIdx : eqSkinOfPvHero;
    previewSkinIdx = pvSi;
    const pvSk = pvHero.skins[pvSi] || pvHero.skins[0];
    const pvChromaIdx = saveData.equippedChroma[pvHero.n] ?? -1;
    const pvChromaLabel = pvChromaIdx >= 0 && CHROMA_PALETTES[pvChromaIdx] ? CHROMA_PALETTES[pvChromaIdx].label : 'Base Finish';
    const pvOwned = pvSi === 0 || !!saveData.ownSkins[pvHero.n + pvSi];
    const pvEquipped = eqSkinOfPvHero === pvSi;
    const pvPrice = pvSk.costCoins || skinCosts[pvSi] || pvSi * 80;

    let h = `
      <div class="skinShopTop">
        <div id="skinPreviewStage" title="Drag left/right to rotate 360°">
          <div id="skinPreviewCanvasMount"></div>
          <div class="skinPreviewOverlay">
            <b>${pvHero.n} · ${pvSk.n}</b>
            <span>${pvSk.tier.toUpperCase()} TIER · ${pvChromaLabel} · Drag to Orbit 360°</span>
          </div>
        </div>
        <div class="skinPreviewControls">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:8px;color:#ffd24a">LOYALTY STAMPS: ${saveData.goldenStamps}/5 (5 = Free Skin!) · 77 HERO SKINS</span>
            <button class="cb sm${saveData.weaponGlowSync ? ' on' : ''}" id="shopGlowSyncBtn">GLOW SYNC: ${saveData.weaponGlowSync ? 'ON' : 'OFF'}</button>
          </div>
          <div style="font-size:8px;color:#d8e2f0;line-height:1.6">
            Previewing: <b style="color:#6af0ff">${pvHero.n} — ${pvSk.n}</b> (${pvSk.tier.toUpperCase()}) · ${pvChromaLabel}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <button class="cb sm${pvEquipped ? ' on' : ' play'}" data-s="${pvHero.id},${pvSi}">${pvEquipped ? '✓ EQUIPPED' : pvOwned ? 'EQUIP SKIN' : `UNLOCK SKIN · 🪙${pvPrice}`}</button>
            <button class="cb sm${pvChromaIdx === -1 ? ' on' : ''}" data-chroma="${pvHero.n},-1">BASE CHROMA</button>
            ${CHROMA_PALETTES.map((chp, ci) => {
              const cOwned = !!saveData.ownChromas[`${pvHero.n}_${ci}`];
              const cOn = pvChromaIdx === ci;
              return `<button class="cb sm${cOn ? ' on' : ''}" style="border-color:${chp.hex}" data-chroma="${pvHero.n},${ci}">${cOn ? '★ ' : cOwned ? '' : '🪙' + chp.costCoins + ' '}${chp.label.split(' ')[0]}</button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    HEROES.forEach(hero => {
      const heroHex = '#' + (hero.ac >>> 0).toString(16).padStart(6, '0');
      const eqSi = saveData.equippedSkin[hero.n] || 0;
      const eqChroma = saveData.equippedChroma[hero.n] ?? -1;
      h += `<div class="sr" style="border-color:${heroHex}">
        <div style="min-width:120px;text-align:left">
          <b style="color:${heroHex}">${hero.n}</b><br/>
          <span style="font-size:7px;color:#aab4cc">${hero.title}</span><br/>
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">
            <button class="cb sm${eqChroma === -1 ? ' on' : ''}" data-chroma="${hero.n},-1">BASE</button>
            ${CHROMA_PALETTES.map((chp, ci) => {
              const cOwned = !!saveData.ownChromas[`${hero.n}_${ci}`];
              const cOn = eqChroma === ci;
              return `<button class="cb sm${cOn ? ' on' : ''}" style="border-color:${chp.hex}" data-chroma="${hero.n},${ci}">${cOn ? '★ ' : cOwned ? '' : '🪙' + chp.costCoins + ' '}${chp.label.split(' ')[0]}</button>`;
            }).join('')}
          </div>
        </div>
        ${hero.skins
          .map((sk, si) => {
            const owned = si === 0 || !!saveData.ownSkins[hero.n + si];
            const equipped = eqSi === si;
            const isPreviewed = pvHero.id === hero.id && pvSi === si;
            const wished = !!saveData.wishlistSkins[hero.n + si];
            const price = sk.costCoins || skinCosts[si] || si * 80;
            const colHex = '#' + (sk.c >>> 0).toString(16).padStart(6, '0');
            const acHex = '#' + (sk.ac >>> 0).toString(16).padStart(6, '0');
            return `<div class="sc${isPreviewed ? ' skinActive' : ''}" data-preview="${hero.id},${si}" style="min-width:136px;cursor:pointer;border-color:${isPreviewed ? '#6af0ff' : equipped ? '#4dff88' : acHex}">
              <div style="width:44px;height:44px;border:2px solid ${acHex};background:linear-gradient(135deg, ${colHex} 52%, ${acHex} 100%);display:flex;align-items:flex-end;justify-content:flex-end;padding:2px;font-size:6px;color:#fff;text-shadow:0 1px 2px #000">${sk.tier === 'golden' ? '★' : sk.tier === 'epic' ? '◆' : ''}</div>
              <b>${sk.n}</b>
              <span style="color:${sk.tier === 'golden' ? '#ffd24a' : sk.tier === 'epic' ? '#b47bff' : '#aab4cc'}">${sk.tier.toUpperCase()}</span>
              <div style="display:flex;gap:4px">
                <button class="cb sm${equipped ? ' on' : ''}" data-s="${hero.id},${si}">${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : '🪙' + price}</button>
                ${!owned ? `<button class="cb sm${wished ? ' on' : ''}" data-wish="${hero.n},${si}" title="Wishlist">${wished ? '♥' : '♡'}</button>` : ''}
              </div>
            </div>`;
          })
          .join('')}
      </div>`;
    });

    shc.innerHTML = h;

    // Mount & update live 3D rotating skin preview
    const previewMount = document.getElementById('skinPreviewCanvasMount');
    if (previewMount) {
      if (!skinPreviewCtrl) skinPreviewCtrl = createSkinPreviewController();
      skinPreviewCtrl.mount(previewMount);
      const spec = buildPreviewCharSpec(pvHero, pvSi, saveData);
      const accState: AccState = {h: 0, b: 0, l: 0, s: 0};
      skinPreviewCtrl.setSpec(spec, accState, HEROES.indexOf(pvHero));
      skinPreviewCtrl.setActive(true);
    }

    const glowBtn = document.getElementById('shopGlowSyncBtn');
    if (glowBtn) {
      glowBtn.onclick = e => {
        e.stopPropagation();
        saveData.weaponGlowSync = !saveData.weaponGlowSync;
        ctx.setSkin();
        ctx.save(true);
        onAfterPurchase();
      };
    }

    shc.querySelectorAll<HTMLElement>('[data-preview]').forEach(card => {
      card.onclick = e => {
        if ((e.target as HTMLElement).closest('button')) return;
        e.stopPropagation();
        const [hid, siStr] = (card.dataset.preview || '').split(',');
        previewHeroId = hid;
        previewSkinIdx = Number(siStr) || 0;
        ctx.sfx(560, 0.04, 'triangle', 0.04);
        renderShopContent(tab, saveData, weapons, skinCosts, ctx, onAfterPurchase);
      };
    });

    shc.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const [hid, siStr] = (btn.dataset.s || '').split(',');
        const hero = HEROES.find(x => x.id === hid);
        const si = Number(siStr);
        if (!hero) return;
        previewHeroId = hero.id;
        previewSkinIdx = si;
        const sk = hero.skins[si];
        const price = sk?.costCoins || skinCosts[si] || si * 80;
        const owned = si === 0 || !!saveData.ownSkins[hero.n + si];
        if (owned) {
          saveData.equippedSkin[hero.n] = si;
        } else if (saveData.goldenStamps >= 5) {
          saveData.goldenStamps -= 5;
          saveData.ownSkins[hero.n + si] = 1;
          saveData.equippedSkin[hero.n] = si;
          ctx.sfx(840, 0.14, 'triangle', 0.08);
        } else if (saveData.coins >= price) {
          saveData.coins -= price;
          saveData.ownSkins[hero.n + si] = 1;
          saveData.equippedSkin[hero.n] = si;
          saveData.goldenStamps = Math.min(5, saveData.goldenStamps + 1);
          ctx.sfx(760, 0.12, 'triangle', 0.08);
        }
        ctx.setSkin();
        ctx.save(true);
        onAfterPurchase();
      };
    });

    shc.querySelectorAll<HTMLButtonElement>('[data-chroma]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const [heroName, ciStr] = (btn.dataset.chroma || '').split(',');
        const heroObj = HEROES.find(x => x.n === heroName);
        if (heroObj) {
          previewHeroId = heroObj.id;
          if (previewSkinIdx === null) previewSkinIdx = saveData.equippedSkin[heroName] || 0;
        }
        const ci = Number(ciStr);
        if (ci === -1) {
          saveData.equippedChroma[heroName] = -1;
        } else {
          const chp = CHROMA_PALETTES[ci];
          const key = `${heroName}_${ci}`;
          if (saveData.ownChromas[key]) {
            saveData.equippedChroma[heroName] = ci;
          } else if (chp && saveData.coins >= chp.costCoins) {
            saveData.coins -= chp.costCoins;
            saveData.ownChromas[key] = 1;
            saveData.equippedChroma[heroName] = ci;
            ctx.sfx(820, 0.1, 'triangle', 0.07);
          }
        }
        ctx.setSkin();
        ctx.save(true);
        onAfterPurchase();
      };
    });

    shc.querySelectorAll<HTMLButtonElement>('[data-wish]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const [heroName, siStr] = (btn.dataset.wish || '').split(',');
        const key = heroName + siStr;
        saveData.wishlistSkins[key] = !saveData.wishlistSkins[key];
        ctx.save(true);
        onAfterPurchase();
      };
    });
    return;
  }

  pauseShopSkinPreview();

  // tab === 'c' : CRATES & GOLDEN
  const now = Date.now();
  const twelveH = 12 * 3600 * 1000;
  const elapsed = now - saveData.supplyCrateLastClaimed;
  const canClaimSupply = elapsed >= twelveH;
  const minsLeft = Math.max(1, Math.ceil((twelveH - elapsed) / 60000));
  const goldenRot = getBiWeeklyGoldenRotation();
  const rerollReady = !saveData.dailyChestRerolled;

  let h = `
    <div class="sr" style="border-color:#4dff88">
      <div class="sc" style="min-width:220px;border-color:#4dff88">
        <b>📦 FREE CREDIT SUPPLY CRATE</b>
        <span>Claim every 12h for +150–400 Credits!</span>
        <button class="cb sm${canClaimSupply ? ' play' : ''}" id="claimSupplyBtn">${canClaimSupply ? 'CLAIM NOW' : `READY IN ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`}</button>
      </div>
      <div class="sc" style="min-width:220px;border-color:#6af0ff">
        <b>🗝️ MYSTERY CHESTS &amp; REROLL</b>
        <span>Keys: ${saveData.chestKeys} · 25%-Off Hero Coupons: ${saveData.unlockCoupons25}</span>
        <span>Silver/Void Chests can drop 25%-Off Hero Unlock Coupons!</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">
          <button class="cb sm" data-chest="bronze">BRONZE (🪙80)</button>
          <button class="cb sm" data-chest="silver">SILVER (🪙180)</button>
          <button class="cb sm" data-chest="void">VOID (★20)</button>
        </div>
        <button class="cb sm${rerollReady ? ' on' : ''}" id="rerollDropBtn">${rerollReady ? '🎲 DAILY REROLL DROP READY' : 'REROLL USED TODAY'}</button>
      </div>
    </div>
    <div class="sr" style="border-color:#ffd24a">
      <div style="width:100%;font-size:8px;color:#ffd24a">✨ BI-WEEKLY GOLDEN SHOP ROTATION (${goldenRot.daysLeft}d remaining)</div>
      ${goldenRot.heroIds
        .map(hid => {
          const hero = HEROES.find(x => x.id === hid) || HEROES[0];
          const si = 5; // Tier 5 Golden skin
          const sk = hero.skins[si];
          const owned = !!saveData.ownSkins[hero.n + si];
          return `<div class="sc" style="min-width:190px;border-color:#ffd24a">
            <b>${hero.n} · ${sk.n}</b>
            <span style="color:#ffd24a">EXCLUSIVE BI-WEEKLY GOLD SKIN</span>
            <button class="cb sm${owned ? ' on' : ''}" data-goldskin="${hero.id},${si}">${owned ? 'OWNED (EQUIPPED)' : 'BUY ★35 GOLD'}</button>
          </div>`;
        })
        .join('')}
    </div>
    <div id="chestOutcomeBox" style="width:100%;font-size:8px;color:#ffd24a;padding:6px"></div>
  `;
  shc.innerHTML = h;

  const claimSupplyBtn = document.getElementById('claimSupplyBtn');
  if (claimSupplyBtn && canClaimSupply) {
    claimSupplyBtn.onclick = e => {
      e.stopPropagation();
      const gainCr = 150 + Math.floor(Math.random() * 251);
      saveData.credits += gainCr;
      saveData.supplyCrateLastClaimed = Date.now();
      ctx.sfx(920, 0.16, 'triangle', 0.1);
      ctx.save(true);
      onAfterPurchase();
      const out = document.getElementById('chestOutcomeBox');
      if (out) out.textContent = `✓ Supply Crate opened! +${gainCr} Credits added.`;
    };
  }

  let lastChestOpened: 'silver' | 'void' | null = null;
  const openChest = (tier: 'bronze' | 'silver' | 'void', isReroll = false) => {
    const out = document.getElementById('chestOutcomeBox');
    if (!isReroll) {
      if (tier === 'bronze') {
        if (saveData.chestKeys > 0) saveData.chestKeys--;
        else if (saveData.coins >= 80) saveData.coins -= 80;
        else {
          if (out) out.textContent = 'Need 1 Key or 80 Coins for Bronze Chest.';
          return;
        }
      } else if (tier === 'silver') {
        if (saveData.coins >= 180) saveData.coins -= 180;
        else {
          if (out) out.textContent = 'Need 180 Coins for Silver Chest.';
          return;
        }
      } else {
        if (saveData.gold >= 20) saveData.gold -= 20;
        else {
          if (out) out.textContent = 'Need 20 Gold for Void Chest.';
          return;
        }
      }
    }

    if (tier === 'silver' || tier === 'void') lastChestOpened = tier;
    const roll = Math.random();
    let msg = '';
    if (tier === 'bronze') {
      const cr = 120 + Math.floor(Math.random() * 140);
      saveData.credits += cr;
      saveData.dust += 15;
      msg = `Bronze Chest: +${cr} Credits & +15 Dust!`;
    } else if (tier === 'silver') {
      if (roll < 0.36) {
        saveData.unlockCoupons25++;
        msg = 'Silver Chest: ★ 25%-OFF HERO UNLOCK COUPON! (+120 Credits)';
        saveData.credits += 120;
      } else {
        const cr = 260 + Math.floor(Math.random() * 220);
        saveData.credits += cr;
        saveData.coins += 80;
        msg = `Silver Chest: +${cr} Credits & +80 Coins!`;
      }
    } else {
      if (roll < 0.55) {
        saveData.unlockCoupons25++;
        const cr = 450;
        saveData.credits += cr;
        msg = `Void Chest: ★ 25%-OFF HERO UNLOCK COUPON + ${cr} Credits!`;
      } else {
        const cr = 650 + Math.floor(Math.random() * 350);
        saveData.credits += cr;
        saveData.gold += 15;
        msg = `Void Chest Jackpot: +${cr} Credits & +15 Gold!`;
      }
    }
    ctx.sfx(960, 0.18, 'triangle', 0.1);
    ctx.save(true);
    ctx.refreshAllUi();
    const out2 = document.getElementById('chestOutcomeBox');
    if (out2) out2.textContent = msg;
    sd.textContent = `🪙 ${saveData.coins} Coins · ◈ ${saveData.credits} Cr · ★ ${saveData.gold} Gold · ✦ ${saveData.dust} Dust`;
  };

  shc.querySelectorAll<HTMLButtonElement>('[data-chest]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      openChest(btn.dataset.chest as 'bronze' | 'silver' | 'void', false);
    };
  });

  const rerollBtn = document.getElementById('rerollDropBtn');
  if (rerollBtn && rerollReady) {
    rerollBtn.onclick = e => {
      e.stopPropagation();
      saveData.dailyChestRerolled = true;
      openChest(lastChestOpened || 'silver', true);
      rerollBtn.textContent = 'REROLL USED TODAY';
      rerollBtn.classList.remove('on');
    };
  }

  shc.querySelectorAll<HTMLButtonElement>('[data-goldskin]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const [hid, siStr] = (btn.dataset.goldskin || '').split(',');
      const hero = HEROES.find(x => x.id === hid);
      const si = Number(siStr);
      if (!hero) return;
      if (saveData.ownSkins[hero.n + si]) {
        saveData.equippedSkin[hero.n] = si;
      } else if (saveData.gold >= 35) {
        saveData.gold -= 35;
        saveData.ownSkins[hero.n + si] = 1;
        saveData.equippedSkin[hero.n] = si;
        ctx.sfx(980, 0.16, 'triangle', 0.1);
      }
      ctx.setSkin();
      ctx.save(true);
      onAfterPurchase();
    };
  });
}

export function renderHubModal(
  tab: 'pass' | 'clans' | 'trials' | 'vote',
  saveData: SaveDataV2,
  ctx: UiSyncCtx
) {
  const body = document.getElementById('hubBody');
  if (!body) return;
  document.querySelectorAll<HTMLElement>('#hubModal [data-hub]').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.hub === tab);
  });

  if (tab === 'pass') {
    const unlockedCount = Object.values(saveData.unlockedHeroes).filter(Boolean).length;
    body.innerHTML = `<div class="hubGrid">
      <div class="hubCard">
        <b>📋 DAILY BOUNTIES</b>
        <button class="cb sm${saveData.autoClaimBounties ? ' on' : ''}" id="hubAutoClaimBtn">AUTO-CLAIM: ${saveData.autoClaimBounties ? 'ON' : 'OFF'}</button>
        ${saveData.bounties
          .map(
            b => `<div style="border-top:1px solid #26304d;padding-top:5px">
              <div>${b.label} (${Math.min(b.target, b.progress)}/${b.target})</div>
              <div style="color:#6af0ff">+${b.rewardCredits} Cr · +${b.rewardCoins} Coins</div>
              ${b.claimed ? '<span style="color:#4dff88">✓ CLAIMED</span>' : b.progress >= b.target ? `<button class="cb sm play" data-bclaim="${b.id}">CLAIM REWARD</button>` : '<span style="color:#8f9bb8">IN PROGRESS</span>'}
            </div>`
          )
          .join('')}
      </div>
      <div class="hubCard">
        <b>🎖️ SEASON PASS (TIER ${saveData.seasonTier}/20)</b>
        <div>XP: ${saveData.seasonXp % 250} / 250 · Tier-Skips: ${saveData.seasonTierSkips}</div>
        <div>Legacy Pass Tier: ${saveData.legacyPassTier}</div>
        <button class="cb sm" id="hubTierSkipBtn"${saveData.seasonTierSkips <= 0 ? ' disabled' : ''}>USE TIER-SKIP (+1 TIER)</button>
        <div style="color:#ffd24a">Current Reward: +200 Credits &amp; +75 Coins per Tier</div>
      </div>
      <div class="hubCard">
        <b>🏆 11-HERO ROSTER MILESTONES (${unlockedCount}/11)</b>
        ${ROSTER_MILESTONES.map(m => {
          const claimed = !!saveData.claimedMilestones[m.id];
          const ready = unlockedCount >= m.count && !claimed;
          return `<div style="border-top:1px solid #26304d;padding-top:5px">
            <div>${m.label}</div>
            <div style="color:#6af0ff">${m.reward}</div>
            ${claimed ? '<span style="color:#4dff88">✓ CLAIMED</span>' : ready ? `<button class="cb sm play" data-mclaim="${m.id}">CLAIM JACKPOT</button>` : '<span style="color:#8f9bb8">LOCKED</span>'}
          </div>`;
        }).join('')}
      </div>
    </div>`;

    document.getElementById('hubAutoClaimBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      saveData.autoClaimBounties = !saveData.autoClaimBounties;
      ctx.save(true);
      renderHubModal('pass', saveData, ctx);
    });
    document.getElementById('hubTierSkipBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      if (saveData.seasonTierSkips > 0 && saveData.seasonTier < 20) {
        saveData.seasonTierSkips--;
        saveData.seasonTier++;
        saveData.credits += 200;
        saveData.coins += 75;
        ctx.sfx(880, 0.14, 'triangle', 0.08);
        ctx.save(true);
        ctx.refreshAllUi();
        renderHubModal('pass', saveData, ctx);
      }
    });
    body.querySelectorAll<HTMLButtonElement>('[data-bclaim]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const b = saveData.bounties.find(x => x.id === btn.dataset.bclaim);
        if (b && !b.claimed && b.progress >= b.target) {
          b.claimed = true;
          saveData.credits += b.rewardCredits;
          saveData.coins += b.rewardCoins;
          saveData.accountXp += b.rewardXp;
          ctx.sfx(860, 0.14, 'triangle', 0.08);
          ctx.save(true);
          ctx.refreshAllUi();
          renderHubModal('pass', saveData, ctx);
        }
      };
    });
    body.querySelectorAll<HTMLButtonElement>('[data-mclaim]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const m = ROSTER_MILESTONES.find(x => x.id === btn.dataset.mclaim);
        if (m && !saveData.claimedMilestones[m.id] && unlockedCount >= m.count) {
          saveData.claimedMilestones[m.id] = true;
          saveData.credits += m.credits;
          saveData.coins += m.coins;
          saveData.gold += m.gold;
          if (m.banner) {
            saveData.cosmetics.banner = m.banner;
            saveData.cosmetics.unlocked[m.banner] = true;
          }
          ctx.sfx(980, 0.2, 'triangle', 0.1);
          ctx.save(true);
          ctx.refreshAllUi();
          renderHubModal('pass', saveData, ctx);
        }
      };
    });
    return;
  }

  if (tab === 'clans') {
    body.innerHTML = `<div class="hubGrid">
      <div class="hubCard">
        <b>🏰 CLAN HALL: [${saveData.clanTag}] ${saveData.clanName}</b>
        <div>Hall Level: ${saveData.clanHallLv} · War Pts: ${saveData.clanWarPts} · Trophies: ${saveData.clanTrophies}</div>
        <button class="cb sm" id="hubClanUpBtn">UPGRADE CLAN HALL (🪙150)</button>
      </div>
      <div class="hubCard">
        <b>⚔️ COMPETITIVE RANKED RP</b>
        <div>Free For All: ${saveData.rankedRp.ffa} RP</div>
        <div>Artifact Hunting: ${saveData.rankedRp.hunt} RP</div>
        <div>4v4 Domination: ${saveData.rankedRp.dom4} RP</div>
        <div>5v5 Escalation: ${saveData.rankedRp.dom5} RP</div>
      </div>
    </div>`;
    document.getElementById('hubClanUpBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      if (saveData.coins >= 150) {
        saveData.coins -= 150;
        saveData.clanHallLv++;
        saveData.clanTrophies += 10;
        ctx.sfx(840, 0.14, 'triangle', 0.08);
        ctx.save(true);
        ctx.refreshAllUi();
        renderHubModal('clans', saveData, ctx);
      }
    });
    return;
  }

  if (tab === 'trials') {
    const hero = HEROES.find(h => h.id === saveData.selectedHeroId) || HEROES[0];
    const relics = [
      {id: 'core', name: 'Artifact Core', desc: '+8 Max HP', cost: 0},
      {id: 'vamp', name: 'Crimson Siphon', desc: '+5 HP healed on elimination', cost: 140},
      {id: 'chrono', name: 'Chrono Coil', desc: '15% faster Skill cooldowns', cost: 180},
      {id: 'swift', name: 'Zephyr Feather', desc: '+6% Base Move Speed', cost: 220},
    ];
    body.innerHTML = `<div class="hubGrid">
      <div class="hubCard">
        <b>🎯 ${hero.n.toUpperCase()} MASTERY TRIALS &amp; RIVALRY</b>
        ${hero.trials.map(t => `<div>• ${t}</div>`).join('')}
        <div style="color:#ff8a80;margin-top:4px">Rivalry (${hero.rivalry.title}): ${hero.rivalry.goal}</div>
      </div>
      <div class="hubCard">
        <b>🔮 EQUIPPED RELIC &amp; LOADOUT PRESETS</b>
        ${relics
          .map(r => {
            const owned = !!saveData.relicsOwned[r.id];
            const eq = saveData.equippedRelic === r.id;
            return `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
              <span>${r.name} (${r.desc})</span>
              <button class="cb sm${eq ? ' on' : ''}" data-relic="${r.id},${r.cost}">${eq ? 'EQUIPPED' : owned ? 'EQUIP' : '🪙' + r.cost}</button>
            </div>`;
          })
          .join('')}
        <div style="border-top:1px solid #26304d;padding-top:6px">
          <b>PRESETS:</b>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">
            ${saveData.loadoutPresets
              .map((p, idx) => `<button class="cb sm" data-preset="${idx}">${p.name}</button>`)
              .join('')}
          </div>
        </div>
      </div>
    </div>`;

    body.querySelectorAll<HTMLButtonElement>('[data-relic]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const [rid, costStr] = (btn.dataset.relic || '').split(',');
        const cost = Number(costStr) || 0;
        if (saveData.relicsOwned[rid]) saveData.equippedRelic = rid;
        else if (saveData.coins >= cost) {
          saveData.coins -= cost;
          saveData.relicsOwned[rid] = true;
          saveData.equippedRelic = rid;
        }
        ctx.save(true);
        ctx.refreshAllUi();
        renderHubModal('trials', saveData, ctx);
      };
    });

    body.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const p = saveData.loadoutPresets[Number(btn.dataset.preset)];
        if (p) {
          if (saveData.unlockedHeroes[p.heroId]) saveData.selectedHeroId = p.heroId;
          if (saveData.ownWeapons[p.weaponIdx]) ctx.equipWeapon(p.weaponIdx);
          if (saveData.relicsOwned[p.relicId]) saveData.equippedRelic = p.relicId;
          ctx.setSkin();
          ctx.save(true);
          ctx.refreshAllUi();
          renderHubModal('trials', saveData, ctx);
        }
      };
    });
    return;
  }

  // tab === 'vote'
  body.innerHTML = `<div class="hubGrid">
    <div class="hubCard">
      <b>🗳️ COMMUNITY WIP HERO VOTE (Tokens: ${saveData.communityVoteTokens})</b>
      ${WIP_HEROES.map(w => {
        const votes = saveData.communityVotesCast[w.id] || 0;
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-top:1px solid #26304d;padding-top:4px">
          <span style="display:flex;align-items:center;gap:6px"><img src="${WIP_PORTRAITS[w.id]}" style="width:24px;height:24px;border:1px solid ${w.ac}"/>${w.n} (${w.title})</span>
          <button class="cb sm" data-vote="${w.id}">VOTE (${votes})</button>
        </div>`;
      }).join('')}
    </div>
    <div class="hubCard">
      <b>📜 RECENT MATCH LOG</b>
      ${saveData.matchLog.length
        ? saveData.matchLog
            .slice(0, 8)
            .map(
              m => `<div style="border-top:1px solid #26304d;padding-top:4px">
                <span style="color:${m.victory ? '#4dff88' : '#ff8a80'}">${m.victory ? 'WIN' : 'RUN'}</span> · ${m.mode.toUpperCase()} · ${m.hero} · ${m.kills}K · +${m.creditsEarned} Cr
              </div>`
            )
            .join('')
        : '<div>No matches logged yet. Play any mode!</div>'}
    </div>
  </div>`;

  body.querySelectorAll<HTMLButtonElement>('[data-vote]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const id = btn.dataset.vote!;
      if (saveData.communityVoteTokens > 0) {
        saveData.communityVoteTokens--;
        saveData.communityVotesCast[id] = (saveData.communityVotesCast[id] || 0) + 1;
        ctx.sfx(780, 0.1, 'triangle', 0.08);
        ctx.save(true);
        renderHubModal('vote', saveData, ctx);
      }
    };
  });
}

export function renderSaveModal(saveData: SaveDataV2, ctx: UiSyncCtx) {
  const body = document.getElementById('saveModalBody');
  if (!body) return;
  const ageSec = Math.max(0, Math.floor((Date.now() - saveData.lastSavedAt) / 1000));
  const backupCode = encodeSaveBackupCode(saveData);

  body.innerHTML = `<div class="hubGrid">
    <div class="hubCard">
      <b>💾 SAVE &amp; BACKUP CONTROLS</b>
      <div>Last Saved: ${ageSec} Seconds Ago</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="cb sm${saveData.autoSave ? ' on' : ''}" id="smAutoBtn">AUTO-SAVE: ${saveData.autoSave ? 'ON' : 'OFF'}</button>
        <button class="cb sm play" id="smSaveNowBtn">SAVE NOW</button>
        <button class="cb sm" id="smDlJsonBtn">DOWNLOAD .JSON</button>
      </div>
      <div style="margin-top:4px">Export Backup Code:</div>
      <textarea class="saveTextarea" id="smExportBox" readonly>${backupCode}</textarea>
      <div>Import Backup Code (Side-by-Side Conflict Resolver):</div>
      <textarea class="saveTextarea" id="smImportBox" placeholder="Paste ART2-... backup code here"></textarea>
      <button class="cb sm" id="smParseImportBtn">INSPECT IMPORT CODE</button>
      <div id="smConflictBox"></div>
    </div>

    <div class="hubCard">
      <b>⚙️ VISUAL, AUDIO &amp; CONTROL SETTINGS</b>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <span>HUD Theme:</span>
        ${(['dark', 'cyan', 'gold', 'crimson'] as const)
          .map(th => `<button class="cb sm${saveData.settings.hudTheme === th ? ' on' : ''}" data-hudth="${th}">${th.toUpperCase()}</button>`)
          .join('')}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <span>Colorblind:</span>
        ${(['none', 'protan', 'deutan', 'tritan'] as const)
          .map(cb => `<button class="cb sm${saveData.settings.colorblind === cb ? ' on' : ''}" data-cblind="${cb}">${cb.toUpperCase()}</button>`)
          .join('')}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <span>Touch Claw Preset:</span>
        ${(['standard', 'claw3', 'claw4'] as const)
          .map(tp => `<button class="cb sm${saveData.settings.touchPreset === tp ? ' on' : ''}" data-tclaw="${tp}">${tp.toUpperCase()}</button>`)
          .join('')}
      </div>
      <label>FOV (${saveData.settings.fov}°): <input id="smFovRange" type="range" min="65" max="105" value="${saveData.settings.fov}" /></label>
      <label>Mouse Sensitivity (${saveData.settings.mouseSens.toFixed(2)}x): <input id="smSensRange" type="range" min="0.4" max="2.2" step="0.05" value="${saveData.settings.mouseSens}" /></label>
      <label>Audio Volume (${Math.round(saveData.settings.audioVol * 100)}%): <input id="smVolRange" type="range" min="0" max="1" step="0.05" value="${saveData.settings.audioVol}" /></label>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="cb sm" id="smOpenKbBtn">⌨️ KEYBINDS</button>
        <button class="cb sm" id="smOpenXhBtn">🎯 CROSSHAIR</button>
      </div>
    </div>
  </div>`;

  document.getElementById('smAutoBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    saveData.autoSave = !saveData.autoSave;
    ctx.save(true);
    ctx.refreshAllUi();
    renderSaveModal(saveData, ctx);
  });
  document.getElementById('smSaveNowBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    ctx.save(true);
    ctx.sfx(840, 0.1, 'triangle', 0.08);
    renderSaveModal(saveData, ctx);
  });
  document.getElementById('smDlJsonBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const blob = new Blob([JSON.stringify(saveData, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'THE_ARTIFACT_SAVE.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  document.getElementById('smParseImportBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    const inp = (document.getElementById('smImportBox') as HTMLTextAreaElement)?.value || '';
    const box = document.getElementById('smConflictBox');
    if (!box) return;
    const res = decodeSaveBackupCode(inp);
    if (!res.ok || !('data' in res)) {
      const errMsg = 'error' in res ? res.error : 'Invalid save code.';
      box.innerHTML = `<div style="color:#ff5a4d">${errMsg}</div>`;
      return;
    }
    pendingImport = res.data;
    const impHeroes = Object.values(pendingImport.unlockedHeroes).filter(Boolean).length;
    const locHeroes = Object.values(saveData.unlockedHeroes).filter(Boolean).length;
    box.innerHTML = `<div style="border:2px solid #ffd24a;padding:6px;margin-top:4px;background:#101422">
      <b>CONFLICT RESOLVER: LOCAL vs IMPORTED</b>
      <div>LOCAL: Lv ${saveData.accountLevel} · ${saveData.credits} Cr · ${saveData.coins} Coins · ${locHeroes}/11 Heroes · ${saveData.stats.totalKills} Kills</div>
      <div>IMPORT: Lv ${pendingImport.accountLevel} · ${pendingImport.credits} Cr · ${pendingImport.coins} Coins · ${impHeroes}/11 Heroes · ${pendingImport.stats.totalKills} Kills</div>
      <div style="display:flex;gap:6px;margin-top:6px">
        <button class="cb sm" id="smKeepLocalBtn">KEEP LOCAL</button>
        <button class="cb sm play" id="smApplyImportBtn">LOAD IMPORTED</button>
      </div>
    </div>`;
    document.getElementById('smKeepLocalBtn')?.addEventListener('click', ev => {
      ev.stopPropagation();
      pendingImport = null;
      box.innerHTML = '<div style="color:#4dff88">Kept local save.</div>';
    });
    document.getElementById('smApplyImportBtn')?.addEventListener('click', ev => {
      ev.stopPropagation();
      if (!pendingImport) return;
      Object.assign(saveData, pendingImport);
      pendingImport = null;
      ctx.applyVisualSettings();
      ctx.setSkin();
      ctx.save(true);
      ctx.refreshAllUi();
      renderSaveModal(saveData, ctx);
    });
  });

  body.querySelectorAll<HTMLButtonElement>('[data-hudth]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      saveData.settings.hudTheme = btn.dataset.hudth as SaveDataV2['settings']['hudTheme'];
      ctx.applyVisualSettings();
      ctx.save(true);
      renderSaveModal(saveData, ctx);
    };
  });
  body.querySelectorAll<HTMLButtonElement>('[data-cblind]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      saveData.settings.colorblind = btn.dataset.cblind as SaveDataV2['settings']['colorblind'];
      ctx.applyVisualSettings();
      ctx.save(true);
      renderSaveModal(saveData, ctx);
    };
  });
  body.querySelectorAll<HTMLButtonElement>('[data-tclaw]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      saveData.settings.touchPreset = btn.dataset.tclaw as SaveDataV2['settings']['touchPreset'];
      ctx.applyVisualSettings();
      ctx.save(true);
      renderSaveModal(saveData, ctx);
    };
  });

  document.getElementById('smFovRange')?.addEventListener('input', ev => {
    saveData.settings.fov = Number((ev.target as HTMLInputElement).value);
    ctx.applyVisualSettings();
    ctx.save(true);
  });
  document.getElementById('smSensRange')?.addEventListener('input', ev => {
    saveData.settings.mouseSens = Number((ev.target as HTMLInputElement).value);
    ctx.save(true);
  });
  document.getElementById('smVolRange')?.addEventListener('input', ev => {
    saveData.settings.audioVol = Number((ev.target as HTMLInputElement).value);
    ctx.applyVisualSettings();
    ctx.save(true);
    const lbl = (ev.target as HTMLInputElement).parentElement;
    if (lbl && lbl.firstChild) {
      lbl.firstChild.textContent = `Audio Volume (${Math.round(saveData.settings.audioVol * 100)}%): `;
    }
  });
  document.getElementById('smOpenKbBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    ctx.openKeybinds();
  });
  document.getElementById('smOpenXhBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    ctx.openCrosshair();
  });

  const resetSetBtn = document.getElementById('saveModalResetSettings');
  if (resetSetBtn) {
    resetSetBtn.onclick = e => {
      e.stopPropagation();
      saveData.settings = createDefaultSave().settings;
      ctx.applyVisualSettings();
      ctx.save(true);
      renderSaveModal(saveData, ctx);
    };
  }
  const resetDataBtn = document.getElementById('saveModalResetData');
  let armedReset = false;
  if (resetDataBtn) {
    resetDataBtn.textContent = 'RESET SAVE DATA';
    resetDataBtn.onclick = e => {
      e.stopPropagation();
      if (!armedReset) {
        armedReset = true;
        resetDataBtn.textContent = 'CONFIRM FULL WIPE?';
        return;
      }
      const fresh = createDefaultSave();
      Object.assign(saveData, fresh);
      ctx.applyVisualSettings();
      ctx.setSkin();
      ctx.save(true);
      ctx.refreshAllUi();
      document.getElementById('saveModal')!.style.display = 'none';
      renderStarterModal(saveData, ctx);
    };
  }
}

export function openJackpotOrbModal(saveData: SaveDataV2, ctx: UiSyncCtx) {
  const modal = document.getElementById('jackpotModal');
  const orb = document.getElementById('jackpotOrb');
  const res = document.getElementById('jackpotResult');
  const btn = document.getElementById('jackpotClaimBtn');
  if (!modal || !orb || !res || !btn) return;

  modal.style.display = 'block';
  orb.classList.add('spinning');
  res.textContent = 'Spinning 5th-Match Credit Jackpot Orb...';
  btn.style.display = 'none';
  ctx.sfx(520, 0.25, 'triangle', 0.08);

  const reward = [250, 400, 650, 900, 1200, 1500][Math.floor(Math.random() * 6)];
  window.setTimeout(() => {
    orb.classList.remove('spinning');
    res.textContent = `🎉 JACKPOT: +${reward} CREDITS!`;
    btn.style.display = 'inline-block';
    ctx.sfx(960, 0.22, 'triangle', 0.1);
  }, 2600);

  btn.onclick = e => {
    e.stopPropagation();
    saveData.credits += reward;
    ctx.save(true);
    ctx.refreshAllUi();
    modal.style.display = 'none';
  };
}
