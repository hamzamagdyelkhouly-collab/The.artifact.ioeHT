import {useEffect, useRef} from 'react';
import {initArtifactGame} from './game/artifactGame';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const cleanup = initArtifactGame(containerRef.current);
    return cleanup;
  }, []);

  return (
    <div ref={containerRef} style={{width: '100%', height: '100%', position: 'relative'}}>
      <div id="hud">
        <div id="sc" />
        <div id="crystalHud">
          <span id="cVoidScore">VOID 0</span>
          <div id="cDots" />
          <span id="cNovaScore">NOVA 0</span>
          <span id="cTimer" />
        </div>
        <div id="hp" />
        <div id="am" />
        <div id="fx" />
        <div id="fx2" />
        <div id="dia" />
        <div id="gpBadge" />
        <div id="mpStatusBadge" />
        <img id="pt" alt="Character portrait" />
        <div id="bh" />
        <div id="hint" />
        <div id="ab" />
        <div id="cross" />
        <div id="hm" />
        <div id="dm" />
        <div id="qcFeed" />
        <div id="capturePrompt">
          <button type="button" id="captureBtn" aria-label="Hold to capture artifact">
            <svg className="captureRingSvg" viewBox="0 0 64 64" aria-hidden="true">
              <circle className="captureRingBg" cx="32" cy="32" r="27" />
              <circle className="captureRingFill" id="captureRingFill" cx="32" cy="32" r="27" />
            </svg>
            <span className="captureBtnCore">◆</span>
          </button>
          <div className="captureMeta">
            <b id="captureLabel">ARTIFACT</b>
            <span id="captureSub">HOLD [G] TO CAPTURE</span>
          </div>
        </div>
      </div>

      {/* Tactical / Sniper / Crossbow Scope Vignette Overlay */}
      <div id="scopeOverlay">
        <div className="scopeRing" />
        <div className="scopeHairH" />
        <div className="scopeHairV" />
        <div className="scopeCenterDot" />
        <div id="scopeZoomTag">2.5x</div>
      </div>

      {/* Work in Progress 2.0s Smooth Fade Toast */}
      <div id="wipToast">Work in Progress</div>

      <div id="qcMenu">
        <div className="qcHead">
          <span>📻 QUICK CHAT</span>
          <span className="qcHint" id="qcHint">
            PRESS 1-8 · T TO CLOSE
          </span>
          <button className="cb sm" id="qcClose">
            CLOSE
          </button>
        </div>
        <div id="qcList" />
      </div>

      <div id="shop">
        <div id="sh">
          <b id="sd" />
          <button className="cb sm" data-t="w">
            WEAPONS
          </button>
          <button className="cb sm" data-t="s">
            77 SKINS &amp; CHROMAS
          </button>
          <button className="cb sm" data-t="c">
            CRATES &amp; GOLDEN
          </button>
          <button className="cb sm" id="sx">
            CLOSE
          </button>
        </div>
        <div id="shc" />
      </div>

      <div id="xhModal">
        <div className="xhBox">
          <div className="xhHead">
            <span style={{fontSize: '12px', color: '#6af0ff'}}>CROSSHAIR STUDIO</span>
            <button className="cb sm" id="xhClose">
              DONE
            </button>
          </div>

          <div className="xhPreview" id="xhPreview">
            <div className="xhTarget" />
            <div
              id="xhPreviewCross"
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
                filter: 'drop-shadow(0 0 1px #000) drop-shadow(0 0 2px rgba(0,0,0,0.9))',
              }}
            />
            <div
              id="xhPreviewHm"
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: '24px',
                height: '24px',
                margin: '-12px',
                pointerEvents: 'none',
                opacity: 0,
                transition: 'opacity 0.15s',
              }}
            />
            <div className="row" style={{position: 'absolute', bottom: '8px', right: '8px', margin: 0}}>
              <button className="cb sm" id="xhTestSpread">
                TEST RECOIL
              </button>
              <button className="cb sm" id="xhTestHit">
                TEST HIT
              </button>
            </div>
          </div>

          <div>
            <span className="xhSecLabel">STYLE</span>
            <div className="xhGrid" id="xhStyles" />
          </div>

          <div>
            <span className="xhSecLabel">COLOR</span>
            <div className="xhGrid" id="xhColors" />
          </div>

          <div className="row" style={{justifyContent: 'space-between', marginTop: 0}}>
            <div>
              <span className="xhSecLabel">SIZE</span>
              <div className="xhGrid" id="xhSizes">
                <button className="cb sm" data-xsz="sm">
                  SMALL
                </button>
                <button className="cb sm" data-xsz="md">
                  MEDIUM
                </button>
                <button className="cb sm" data-xsz="lg">
                  LARGE
                </button>
              </div>
            </div>

            <div>
              <span className="xhSecLabel">OPTIONS</span>
              <div className="xhGrid">
                <button className="cb sm" id="xhDotBtn">
                  CENTER DOT: ON
                </button>
                <button className="cb sm" id="xhDynBtn">
                  DYNAMIC SPREAD: ON
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="kbModal">
        <div className="kbBox">
          <div className="kbHead">
            <span style={{fontSize: '12px', color: '#6af0ff'}}>KEY REMAPPING</span>
            <div className="row" style={{marginTop: 0}}>
              <button className="cb sm" id="kbReset">
                RESET DEFAULTS
              </button>
              <button className="cb sm" id="kbClose">
                DONE
              </button>
            </div>
          </div>
          <div className="kbStatus" id="kbStatus">
            Click any control below, then press a key or mouse button to rebind (ESC cancels)
          </div>
          <div className="kbList" id="kbList" />
        </div>
      </div>

      <div id="cmpModal">
        <div className="cmpBox">
          <div className="cmpHead">
            <span style={{fontSize: '12px', color: '#6af0ff'}}>HERO COMPARISON</span>
            <div className="row" style={{marginTop: 0}}>
              <button className="cb sm" id="cmpSwap">
                ⇄ SWAP
              </button>
              <button className="cb sm" id="cmpClose">
                DONE
              </button>
            </div>
          </div>
          <div className="cmpCols">
            <div className="cmpCol">
              <div className="cmpPickRow">
                <button className="cb sm" id="cmpPrevA" aria-label="Previous Hero A">
                  ◀
                </button>
                <select id="cmpSelA" className="cmpSelect" aria-label="Select Hero A" />
                <button className="cb sm" id="cmpNextA" aria-label="Next Hero A">
                  ▶
                </button>
              </div>
              <div className="cmpCard" id="cmpCardA" />
            </div>
            <div className="cmpCol">
              <div className="cmpPickRow">
                <button className="cb sm" id="cmpPrevB" aria-label="Previous Hero B">
                  ◀
                </button>
                <select id="cmpSelB" className="cmpSelect" aria-label="Select Hero B" />
                <button className="cb sm" id="cmpNextB" aria-label="Next Hero B">
                  ▶
                </button>
              </div>
              <div className="cmpCard" id="cmpCardB" />
            </div>
          </div>
          <div className="cmpRows" id="cmpRows" />
        </div>
      </div>

      {/* First-Time Launch Starter Hero Selection UI */}
      <div id="starterModal">
        <div className="hubBox">
          <div className="kbHead">
            <span style={{fontSize: '12px', color: '#ffd24a'}}>CHOOSE YOUR FREE STARTER HERO</span>
          </div>
          <p style={{fontSize: '8px', color: '#aab4cc', margin: '4px 0 8px', textAlign: 'left'}}>
            Pick 1 of the 4 Starter Heroes for free to begin your journey. Earn Credits from matches &amp; crates to unlock the remaining 10 heroes!
          </p>
          <div id="starterGrid" />
        </div>
      </div>

      {/* Progression & Economy Hub Modal */}
      <div id="hubModal">
        <div className="hubBox">
          <div className="kbHead">
            <span style={{fontSize: '12px', color: '#6af0ff'}}>ARTIFACT COMMAND HUB</span>
            <div className="row" style={{marginTop: 0}}>
              <button className="cb sm on" data-hub="pass">
                PASS &amp; BOUNTIES
              </button>
              <button className="cb sm" data-hub="clans">
                CLANS &amp; RANKED
              </button>
              <button className="cb sm" data-hub="trials">
                TRIALS &amp; RELICS
              </button>
              <button className="cb sm" data-hub="vote">
                HERO VOTE &amp; LOG
              </button>
              <button className="cb sm" id="hubClose">
                DONE
              </button>
            </div>
          </div>
          <div id="hubBody" />
        </div>
      </div>

      {/* Save System & Advanced Settings Modal */}
      <div id="saveModal">
        <div className="hubBox">
          <div className="kbHead">
            <span style={{fontSize: '12px', color: '#4dff88'}}>SAVE SYSTEM &amp; SETTINGS</span>
            <div className="row" style={{marginTop: 0}}>
              <button className="cb sm" id="saveModalResetSettings">
                RESET SETTINGS
              </button>
              <button className="cb sm" id="saveModalResetData" style={{borderColor: '#ff5a4d', color: '#ff8a80'}}>
                RESET SAVE DATA
              </button>
              <button className="cb sm" id="saveModalClose">
                DONE
              </button>
            </div>
          </div>
          <div id="saveModalBody" />
        </div>
      </div>

      {/* 5th-Match Credit Jackpot Orb Spin Modal */}
      <div id="jackpotModal">
        <div className="hubBox" style={{maxWidth: '420px', textAlign: 'center'}}>
          <span style={{fontSize: '12px', color: '#ffd24a'}}>✨ 5TH-MATCH CREDIT JACKPOT ORB ✨</span>
          <div id="jackpotOrb">◈</div>
          <div id="jackpotResult" style={{fontSize: '10px', color: '#6af0ff', minHeight: '28px'}}>
            Spinning Credit Orb...
          </div>
          <button className="cb play" id="jackpotClaimBtn" style={{display: 'none', margin: '6px auto 0'}}>
            CLAIM CREDITS
          </button>
        </div>
      </div>

      <div id="rot">Rotate your phone sideways ↻</div>

      <div id="tc">
        <div id="jz" />
        <div id="lz" />
        <div id="jr">
          <div id="jk" />
        </div>
        <div className="tb" id="bf">
          FIRE
        </div>
        <div className="tb" id="bscope">
          SCOPE
        </div>
        <div className="tb" id="bj">
          JUMP
        </div>
        <div className="tb" id="ba">
          SKILL 1
        </div>
        <div className="tb" id="ba2">
          SKILL 2
        </div>
        <div className="tb" id="bult">
          ULT
        </div>
        <div className="tb" id="bstance">
          STANCE
        </div>
        <div className="tb" id="bs">
          SPRINT
        </div>
        <div className="tb" id="br">
          RELOAD
        </div>
        <div className="tb" id="bv">
          VIEW
        </div>
        <div className="tb" id="bc">
          SLIDE /<br />
          CROUCH
        </div>
        <div className="tb" id="bp">
          PAUSE
        </div>
        <div className="tb" id="bq">
          CHAT
        </div>
        <div className="tb" id="bcapture">
          CAPTURE
        </div>
      </div>

      <div id="ov">
        {/* Top Utility & Auto-Save Bar */}
        <div id="topSaveBar">
          <div id="currencyBar" />
          <div className="row" style={{marginTop: 0, gap: '6px'}}>
            <button className="cb sm soundToggleBtn on" id="topSoundBtn" title="Toggle Game Sound">
              🔊 SOUND: ON
            </button>
            <button className="cb sm" id="autoSaveBtn" title="Last Saved 0 Seconds Ago">
              💾 AUTO-SAVE: ON
            </button>
            <span id="autoSaveBadge">✓ GAME SAVED</span>
            <button className="cb sm" id="hubOpen">
              🏛️ HUB
            </button>
            <button className="cb sm" id="settingsOpen">
              ⚙️ SAVE &amp; SETTINGS
            </button>
          </div>
        </div>

        <h1 id="t">THE ARTIFACT</h1>
        <p id="st" />
        <div id="dlg">
          <canvas id="dcv" width="160" height="90" />
          <div id="dbx">
            <img id="dpt" alt="" />
            <div>
              <b id="dnm" />
              <p id="dtx" />
            </div>
          </div>
        </div>

        <div id="pick">
          <p>Choose your input device</p>
          <div className="row">
            <button className="cb" id="cp">
              🖥️ PC
            </button>
            <button className="cb" id="cm">
              📱 Mobile
            </button>
            <button className="cb" id="cg">
              🎮 Controller
            </button>
          </div>
        </div>

        <div id="gpc">
          <div className="gd">
            <b>Fire</b>Left click (hold = auto)
          </div>
          <div className="gd">
            <b>Scope</b>Right click (ADS zoom)
          </div>
          <div className="gd">
            <b>Reload</b>R
          </div>
          <div className="gd">
            <b>Sprint</b>Hold Shift
          </div>
          <div className="gd">
            <b>Move</b>W A S D
          </div>
          <div className="gd">
            <b>Skills</b>Q / E · Ult F · Stance X · Capture G
          </div>
        </div>

        <div id="gcWrap">
          <div id="gpStatus">🎮 Connect a controller &amp; press any button</div>
          <div id="gc">
            <div className="gd">
              <b>Move</b>Left Stick
            </div>
            <div className="gd">
              <b>Aim</b>Right Stick
            </div>
            <div className="gd">
              <b>Fire</b>RT / R2
            </div>
            <div className="gd">
              <b>Scope</b>LT / L2
            </div>
            <div className="gd">
              <b>Jump</b>A / Cross
            </div>
            <div className="gd">
              <b>Slide</b>B / Circle
            </div>
            <div className="gd">
              <b>Reload</b>X / Square
            </div>
            <div className="gd">
              <b>View</b>Y / Triangle
            </div>
            <div className="gd">
              <b>Sprint</b>LB / L3
            </div>
            <div className="gd">
              <b>Skill 1</b>RB / R1
            </div>
            <div className="gd">
              <b>Quick Chat</b>D-Pad Up
            </div>
            <div className="gd">
              <b>Pause</b>Start / Menu
            </div>
          </div>
          <div className="row" id="gpSensRow" style={{marginTop: '4px'}}>
            <span style={{opacity: 0.85, fontSize: '8px'}}>Aim Sensitivity</span>
            <button className="cb sm" data-gs="low">
              Low
            </button>
            <button className="cb sm on" data-gs="med">
              Medium
            </button>
            <button className="cb sm" data-gs="high">
              High
            </button>
          </div>
        </div>

        <div id="gm">
          <p>Left thumb: move · Drag right side: aim</p>
          <p>Buttons: FIRE, SCOPE, RELOAD, SPRINT, JUMP, SLIDE, SKILL 1/2, ULT, STANCE</p>
        </div>

        <div id="pauseBar">
          <div className="row">
            <button className="cb play" id="resumeBtn">
              ▶ RESUME
            </button>
            <button className="cb sm soundToggleBtn on" id="pauseSoundBtn" title="Toggle Game Sound">
              🔊 SOUND: ON
            </button>
            <button className="cb sm" id="pauseXhBtn">
              🎯 CROSSHAIR
            </button>
            <button className="cb sm" id="pauseKbBtn">
              ⌨️ KEYBINDS
            </button>
            <button className="cb sm" id="pauseMenuBtn">
              🏠 MAIN MENU
            </button>
          </div>
        </div>

        <div id="cfg">
          {/* Instant Next-Unlock Tracker & Active Event Banners */}
          <div id="nextUnlockBar">
            <div id="nextUnlockText">6,400 / 9,200 Credits to unlock The Void</div>
            <div id="nextUnlockTrack">
              <div id="nextUnlockFill" />
            </div>
          </div>
          <div id="surgeBar" />

          <div className="row">
            <span style={{opacity: 0.8, fontSize: '8px'}}>Controls</span>
            <button className="cb sm" data-dev="p" id="cp2">
              🖥️ PC
            </button>
            <button className="cb sm" data-dev="m" id="cm2">
              📱 Mobile
            </button>
            <button className="cb sm" data-dev="g" id="cg2">
              🎮 Controller
            </button>
            <button className="cb sm" data-v="1">
              1st Person
            </button>
            <button className="cb sm on" data-v="3">
              3rd Person
            </button>
            <button className="cb sm soundToggleBtn on" id="menuSoundBtn" title="Toggle Game Sound">
              🔊 SOUND: ON
            </button>
          </div>

          <div className="row">
            <button className="cb sm" data-m="story">
              📖 Story
            </button>
            <button className="cb sm" data-m="train">
              🎯 Training
            </button>
            <button className="cb sm on" data-m="waves">
              🌊 Waves + Boss
            </button>
            <button className="cb sm" data-m="ffa">
              ⚔️ Free for all
            </button>
            <button className="cb sm" data-m="hunt">
              💎 Artifact Hunting
            </button>
            <button className="cb sm" data-m="dom4">
              🔷 4v4 Domination
            </button>
            <button className="cb sm" data-m="dom5">
              ⚡ 5v5 Escalation
            </button>
          </div>

          {/* Multiplayer Server Region & Squad Queue Bar */}
          <div className="row" id="mpBar">
            <span style={{fontSize: '7px', color: '#6af0ff'}}>SERVER:</span>
            <button className="cb sm" data-srv="me">
              ME
            </button>
            <button className="cb sm on" data-srv="eu">
              EU
            </button>
            <button className="cb sm" data-srv="asia">
              ASIA
            </button>
            <input id="lobbyCode" type="text" maxLength={12} placeholder="Lobby: PUBLIC" />
            <button className="cb sm" id="squadBtn">
              👥 SQUAD (+20%)
            </button>
            <button className="cb sm" id="mentorBtn">
              🎓 MENTOR (+30%)
            </button>
            <span id="srvCounts" style={{fontSize: '7px', color: '#4dff88'}} />
          </div>

          {/* Hero Role Filters */}
          <div className="row" id="roleFilters">
            <button className="cb sm on" data-role="all">
              ALL 11 + WIP
            </button>
            <button className="cb sm" data-role="starter">
              STARTERS
            </button>
            <button className="cb sm" data-role="duelist">
              DUELISTS
            </button>
            <button className="cb sm" data-role="tank">
              TANKS/WARDENS
            </button>
            <button className="cb sm" data-role="support">
              SUPPORT/CONTROL
            </button>
            <button className="cb sm" data-role="wip">
              WIP LOCKED (5)
            </button>
          </div>

          <div className="row" id="chr" />
          <div id="heroShowcaseRow">
            <img id="art" alt="" />
            <div id="heroInfoCol">
              <p id="cd" />
              <div className="row" id="heroActionRow" style={{justifyContent: 'flex-start', marginTop: '4px'}}>
                <button className="cb sm" id="stanceBtn">
                  ⚔️ STANCE: SHOP WEAPON
                </button>
                <button className="cb sm" id="unlockHeroBtn" style={{display: 'none'}} />
                <button className="cb sm" id="targetUnlockBtn">
                  📌 TRACK UNLOCK
                </button>
                <button className="cb sm" id="affinityBtn">
                  💬 AFFINITY
                </button>
                <button className="cb sm" id="masteredToggle" style={{display: 'none'}}>
                  ✨ MASTERED: OFF
                </button>
              </div>
              <div id="masteryWrap">
                <span id="masteryText">MASTERY 0%</span>
                <div id="masteryTrack">
                  <div id="masteryFill" />
                </div>
              </div>
              <div className="row" id="chromaBar" style={{justifyContent: 'flex-start', marginTop: '4px'}} />
            </div>
          </div>

          <div className="row" id="acr">
            <button className="cb sm" data-a="h" />
            <button className="cb sm" data-a="b" />
            <button className="cb sm" data-a="l" />
            <button className="cb sm" data-a="s" />
          </div>

          <div className="row" id="qr">
            <span style={{opacity: 0.8, fontSize: '8px'}}>Graphics</span>
            <button className="cb sm" data-q="potato">
              🥔 Potato
            </button>
            <button className="cb sm" data-q="low">
              Low
            </button>
            <button className="cb sm on" data-q="med">
              Medium
            </button>
            <button className="cb sm" data-q="high">
              High
            </button>
            <button className="cb sm" data-q="legacy">
              Legacy
            </button>
          </div>

          <div className="row">
            <button className="cb sm" id="shw">
              WEAPONS (SNIPER/CROSSBOW)
            </button>
            <button className="cb sm" id="shs">
              SKINS &amp; CHROMAS
            </button>
            <button className="cb sm" id="xhOpen">
              🎯 CROSSHAIR
            </button>
            <button className="cb sm" id="kbOpen">
              ⌨️ KEYBINDS
            </button>
            <button className="cb sm" id="cmpOpen">
              ⚖️ COMPARE
            </button>
            <button className="cb sm" id="mapb">
              🗺️ Map: Mazean Nexus
            </button>
          </div>

          <div id="maps" />

          <div className="row" style={{marginTop: '10px'}}>
            <button className="cb play" id="playBtn">
              ▶ PLAY NOW
            </button>
            <button className="cb sm" id="dlHtml">
              ⬇ SAVE GAME (.HTML)
            </button>
          </div>
        </div>

        <div id="statsPanel">
          <div id="statsHead">
            <div>
              <span id="statsTitle">📊 PLAYER STATS</span>
              <span id="statsSub">ALL GAME MODES</span>
            </div>
            <button className="cb sm" id="statsReset">
              RESET STATS
            </button>
          </div>
          <div id="statsGrid">
            <div className="statCard">
              <span className="statLabel">TOTAL KILLS</span>
              <span className="statValue accent" id="stKills">
                0
              </span>
              <span className="statSub" id="stKillsSub">
                Across all modes
              </span>
            </div>
            <div className="statCard">
              <span className="statLabel">TIME PLAYED</span>
              <span className="statValue cyan" id="stTime">
                00:00
              </span>
              <span className="statSub" id="stTimeSub">
                0 runs completed
              </span>
            </div>
            <div className="statCard">
              <span className="statLabel">MOST-USED HERO</span>
              <div className="statHeroRow">
                <img id="statHeroImg" alt="" />
                <span className="statValue" id="stHero">
                  —
                </span>
              </div>
              <span className="statSub" id="stHeroSub">
                Play any mode to track
              </span>
            </div>
            <div className="statCard">
              <span className="statLabel">VICTORIES</span>
              <span className="statValue green" id="stWins">
                0
              </span>
              <span className="statSub" id="stWinsSub">
                Best Wave: 0 · Acc: 0%
              </span>
            </div>
          </div>
          <div id="statsHistoryWrap">
            <div className="statsHistoryHead">
              <span className="statsHistoryTitle">📜 RECENT MATCHES (LAST 10)</span>
              <span className="statsHistoryCount" id="stHistCount">
                0 / 10
              </span>
            </div>
            <div id="statsHistoryList" />
          </div>
        </div>

        <div id="lbPanel">
          <div id="lbHead">
            <div>
              <span id="lbTitle">🏆 ONLINE LEADERBOARDS</span>
              <span id="lbSub">WAVES + BOSS</span>
            </div>
            <div className="row" style={{marginTop: 0}}>
              <button className="cb sm on" id="lbSortTime">
                ⏱ SURVIVAL TIME
              </button>
              <button className="cb sm" id="lbSortKills">
                💀 KILLS
              </button>
              <button className="cb sm" id="lbRefresh">
                ↻ REFRESH
              </button>
            </div>
          </div>

          <div id="lbControls">
            <label id="lbNameWrap" htmlFor="lbName">
              <span>CALLSIGN</span>
              <input
                id="lbName"
                type="text"
                maxLength={16}
                placeholder="Survivor"
                autoComplete="off"
              />
            </label>
            <span style={{fontSize: '7px', color: '#8f9bb8'}}>
              Waves + Boss runs auto-submit on finish
            </span>
          </div>

          <div id="lbList">
            <div className="lbRow hdr">
              <span>#</span>
              <span>PLAYER</span>
              <span>WAVE</span>
              <span>TIME</span>
              <span>KILLS</span>
              <span>SCORE</span>
            </div>
            <div id="lbRows" />
          </div>
          <div id="lbMsg">Loading leaderboards...</div>
        </div>

        <p id="tip" />
        <p id="s">Click to play</p>
      </div>
    </div>
  );
}
