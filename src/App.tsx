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
        <div id="hp" />
        <div id="am" />
        <div id="fx" />
        <div id="fx2" />
        <div id="dia" />
        <div id="gpBadge" />
        <img id="pt" alt="Character portrait" />
        <div id="bh" />
        <div id="hint" />
        <div id="ab" />
        <div id="cross" />
        <div id="hm" />
        <div id="dm" />
      </div>

      <div id="shop">
        <div id="sh">
          <b id="sd" />
          <button className="cb sm" data-t="w">
            WEAPONS
          </button>
          <button className="cb sm" data-t="s">
            SKINS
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
        <div className="tb" id="bj">
          JUMP
        </div>
        <div className="tb" id="br">
          RELOAD
        </div>
        <div className="tb" id="bs">
          SPRINT
        </div>
        <div className="tb" id="bv">
          VIEW
        </div>
        <div className="tb" id="ba">
          SKILL
        </div>
        <div className="tb" id="bc">
          SLIDE /<br />
          CROUCH
        </div>
        <div className="tb" id="bp">
          PAUSE
        </div>
      </div>

      <div id="ov">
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
            <b>Reload</b>R
          </div>
          <div className="gd">
            <b>Sprint</b>Hold Shift
          </div>
          <div className="gd">
            <b>Move</b>W A S D
          </div>
          <div className="gd">
            <b>Aim</b>Mouse
          </div>
          <div className="gd">
            <b>Jump</b>Space
          </div>
          <div className="gd">
            <b>View</b>V (1st/3rd)
          </div>
          <div className="gd">
            <b>Crouch</b>C (slide while sprinting)
          </div>
          <div className="gd">
            <b>Skill</b>Q (ability)
          </div>
          <div className="gd">
            <b>Pause</b>Esc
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
              <b>Zoom</b>LT / L2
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
              <b>Skill</b>RB / R1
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
          <p>Buttons: FIRE, RELOAD, SPRINT, JUMP, SLIDE, SKILL, PAUSE</p>
        </div>

        <div id="pauseBar">
          <div className="row">
            <button className="cb play" id="resumeBtn">
              ▶ RESUME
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
          </div>

          <div className="row">
            <button className="cb sm" data-v="1">
              First person
            </button>
            <button className="cb sm on" data-v="3">
              Third person
            </button>
          </div>

          <div className="row" id="chr" />
          <img id="art" alt="" />
          <p id="cd" />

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
              WEAPON SHOP
            </button>
            <button className="cb sm" id="shs">
              SKIN SHOP
            </button>
            <button className="cb sm" id="xhOpen">
              🎯 CROSSHAIR
            </button>
            <button className="cb sm" id="kbOpen">
              ⌨️ KEYBINDS
            </button>
            <button className="cb sm" id="mapb">
              🗺️ Map: Arena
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
