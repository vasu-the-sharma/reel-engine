import type { CSSProperties } from 'react';
import { fontCss } from '../fonts';

const getStage = () => {
  const params = new URLSearchParams(window.location.search);
  const stage = params.get('stage');

  if (stage === 'white' || stage === 'photo' || stage === 'site') return stage;

  return 'white';
};

const getInputValue = () => new URLSearchParams(window.location.search).get('value') ?? '';

type CaptureSfSymbolName = 'photo' | 'memories' | 'person' | 'send' | 'stop' | 'plus';

const CAPTURE_SF_SYMBOLS: Record<CaptureSfSymbolName, string> = {
  photo: '/sf-symbols/photo.png',
  memories: '/sf-symbols/memories.png',
  person: '/sf-symbols/person.png',
  send: '/sf-symbols/send.png',
  stop: '/sf-symbols/stop.png',
  plus: '/sf-symbols/plus.png',
};

const CaptureSfSymbol = ({ name, className = '' }: { name: CaptureSfSymbolName; className?: string }) => (
  <span
    className={`sf-symbol ${className}`.trim()}
    aria-hidden="true"
    style={
      {
        '--sf-symbol-image': `url("${CAPTURE_SF_SYMBOLS[name]}")`,
      } as CSSProperties
    }
  />
);

const atlasChatInputCss = `
  ${fontCss}

  :root {
    --bg: #FFFFFF;
    --bg-input: #F4F4F7;
    --text-primary: #1C1C1E;
    --text-secondary: #6B7280;
    --text-placeholder: #9CA3AF;
    --accent-hover: #2B7FE0;
    --border: rgba(0, 0, 0, 0.08);
    --border-focus: rgba(74, 158, 255, 0.4);
    --font-sans: var(--reel-font-sans);
    --text-sm: 0.8125rem;
    --text-base: 0.9375rem;
    --space-2: 8px;
    --space-3: 12px;
    --space-5: 20px;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --radius-xl: 18px;
    --ease: cubic-bezier(0.25, 0.1, 0.25, 1);
    --duration: 150ms;
    --chat-max: 640px;
  }

  #input-bar {
    width: min(calc(var(--chat-max) + 40px), calc(100vw - 64px));
    flex-shrink: 0;
    padding: var(--space-3) var(--space-5) var(--space-5);
    background: transparent;
  }
  #input-bar.hidden { display: none; }

  .input-wrap {
    max-width: var(--chat-max);
    width: 100%;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    background: var(--bg-input);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    padding: var(--space-2);
    transition: border-color var(--duration) var(--ease);
  }
  .input-wrap:focus-within { border-color: var(--border-focus); }

  .agent-attach {
    position: relative;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
  }

  .attach-btn {
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font: 400 23px/1 var(--font-sans);
    padding: 0 0 2px;
    transition: color var(--duration) var(--ease), background var(--duration) var(--ease);
  }
  .attach-btn:hover,
  .attach-btn[aria-expanded="true"] {
    color: var(--text-primary);
    background: rgba(0, 0, 0, 0.04);
  }
  .sf-symbol {
    display: block;
    width: 100%;
    height: 100%;
    background: currentColor;
    -webkit-mask-image: var(--sf-symbol-image);
    -webkit-mask-position: center;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-size: contain;
    mask-image: var(--sf-symbol-image);
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
    pointer-events: none;
    user-select: none;
  }
  .attach-btn .sf-symbol {
    width: 19px;
    height: 19px;
  }

  .attach-menu {
    position: absolute;
    left: 0;
    bottom: 44px;
    width: 244px;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--bg);
    z-index: 20;
  }
  .attach-menu[hidden] { display: none; }

  .attach-menu-row {
    width: 100%;
    appearance: none;
    border: 0;
    border-top: 1px solid var(--border);
    background: transparent;
    color: var(--text-primary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 12px 14px;
    font: 400 var(--text-sm)/1.2 var(--font-sans);
    text-align: left;
  }
  .attach-menu-row:first-child { border-top: 0; }
  .attach-menu-row:hover { background: rgba(0, 0, 0, 0.025); }
  .attach-menu-main {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .attach-menu-icon {
    width: 18px;
    height: 18px;
    color: var(--text-secondary);
    flex: 0 0 auto;
  }
  .attach-switch {
    --switch-travel: 0px;
    position: relative;
    width: 62px;
    height: 27px;
    border: 0;
    border-radius: 999px;
    background: rgba(120, 120, 128, 0.28);
    flex: 0 0 auto;
    overflow: visible;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.035);
    transition:
      background-color 180ms cubic-bezier(.22, .61, .36, 1),
      box-shadow 180ms cubic-bezier(.22, .61, .36, 1);
    pointer-events: none;
  }
  .attach-switch::before {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 36px;
    height: 23px;
    border-radius: 999px;
    background: #fff;
    box-shadow:
      0 2px 5px rgba(0, 0, 0, 0.15),
      0 1px 1px rgba(0, 0, 0, 0.06),
      inset 0 0 0 0.5px rgba(0, 0, 0, 0.04);
    transform: translate3d(var(--switch-travel), 0, 0);
    transition:
      transform 180ms cubic-bezier(.2, .9, .24, 1),
      box-shadow 150ms ease;
  }
  .attach-switch[aria-checked="true"] {
    --switch-travel: 22px;
    background: #34c759;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.02);
  }

  .input-wrap textarea {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-family: var(--font-sans);
    font-size: var(--text-base);
    color: var(--text-primary);
    resize: none;
    line-height: 1.5;
    padding: var(--space-2) 0;
    min-height: 24px;
    max-height: 120px;
  }
  .input-wrap textarea::placeholder { color: var(--text-placeholder); }

  .stop-btn {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    background: var(--text-primary);
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .stop-btn.hidden { display: none; }
  .stop-btn:hover { background: var(--text-primary); }
  .stop-btn .sf-symbol { width: 14px; height: 14px; color: #fff; }
  .send-btn {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    background: var(--text-primary);
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transform: scale(0.85);
    transition: opacity var(--duration) var(--ease), transform var(--duration) var(--ease), background var(--duration) var(--ease);
    pointer-events: none;
  }
  .send-btn.visible { opacity: 1; transform: scale(1); pointer-events: auto; }
  .send-btn:hover { background: var(--accent-hover); }
  .send-btn .sf-symbol { width: 16px; height: 16px; color: #fff; }
`;

export const ConversationCapture = () => {
  const stage = getStage();
  const inputValue = getInputValue();
  const sendEnabled = inputValue.trim().length > 0;

  return (
    <main className={`conversation-capture is-${stage}`}>
      <style>{atlasChatInputCss}</style>
      <div className="conversation-backdrop" aria-hidden="true" />
      <section className="conversation-stage" aria-label="Conversation capture stage">
        <div id="input-bar">
          <div className="input-wrap" data-shot-element="chatbar">
            <div className="agent-attach">
              <button
                id="attach-btn"
                className="attach-btn"
                type="button"
                aria-label="Add"
                aria-expanded="false"
              >
                <CaptureSfSymbol name="plus" />
              </button>
              <div className="attach-menu" role="menu" aria-label="Add" hidden>
                <button className="attach-menu-row" type="button" role="menuitem">
                  <span className="attach-menu-main">
                    <CaptureSfSymbol name="photo" className="attach-menu-icon" />
                    <span>Images</span>
                  </span>
                </button>
                <button className="attach-menu-row" type="button" role="menuitem">
                  <span className="attach-menu-main">
                    <CaptureSfSymbol name="memories" className="attach-menu-icon" />
                    <span>Files</span>
                  </span>
                </button>
                <button
                  className="attach-menu-row"
                  type="button"
                  role="menuitem"
                  aria-label="Open personalization"
                >
                  <span className="attach-menu-main">
                    <CaptureSfSymbol name="person" className="attach-menu-icon" />
                    <span>Personalization</span>
                  </span>
                  <span
                    className="attach-switch"
                    role="switch"
                    aria-checked="false"
                    aria-label="Personalization"
                  />
                </button>
              </div>
            </div>
            <textarea
              id="chat-input"
              rows={1}
              placeholder="Ask anything"
              autoComplete="off"
              value={inputValue}
              readOnly
            />
            <button id="stop-btn" className="stop-btn hidden" type="button" aria-label="Stop response">
              <CaptureSfSymbol name="stop" />
            </button>
            <button
              id="send-btn"
              className={sendEnabled ? 'send-btn visible' : 'send-btn'}
              type="button"
              aria-label="Send message"
              aria-disabled={!sendEnabled}
            >
              <CaptureSfSymbol name="send" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
