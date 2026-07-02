import { fontCss } from '../fonts';

const getCopy = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    kicker: params.get('kicker') ?? '',
    copy: params.get('copy') ?? "Ask anything.",
    mode: params.get('mode') ?? 'statement',
  };
};

const textPlateCss = `
  ${fontCss}

  .text-plate {
    min-height: 100vh;
    height: 100vh;
    overflow: hidden;
    display: grid;
    place-items: center;
    background: #ffffff;
    color: #000000;
    font-family: var(--reel-font-display);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .text-plate-inner {
    width: min(980px, calc(100vw - 96px));
    display: grid;
    gap: 18px;
  }

  .text-plate-kicker {
    color: #6b6b70;
    font: 400 13px/1.2 var(--reel-font-mono);
  }

  .text-plate-copy {
    margin: 0;
    max-width: 920px;
    font-size: clamp(44px, 7vw, 104px);
    line-height: 1.02;
    font-weight: 400;
    letter-spacing: 0;
    white-space: pre-line;
  }

  .text-plate.is-agent .text-plate-inner {
    width: min(860px, calc(100vw - 96px));
  }

  .text-plate.is-agent .text-plate-copy {
    color: #363636;
    font-size: clamp(34px, 5.1vw, 72px);
    line-height: 1.13;
  }

  .text-plate.is-code .text-plate-copy {
    font-family: var(--reel-font-mono);
    font-size: clamp(34px, 5.4vw, 74px);
    line-height: 1.18;
  }
`;

export const TextPlateCapture = () => {
  const { kicker, copy, mode } = getCopy();

  return (
    <main className={`text-plate is-${mode}`}>
      <style>{textPlateCss}</style>
      <section className="text-plate-inner" aria-label="Text plate">
        {kicker ? <span className="text-plate-kicker">{kicker}</span> : null}
        <h1 className="text-plate-copy">{copy}</h1>
      </section>
    </main>
  );
};
