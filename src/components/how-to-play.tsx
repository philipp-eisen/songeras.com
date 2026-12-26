import { TRADE_COST } from '../../shared/game-rules'

const STEPS = [
  {
    title: 'Listen',
    text: 'A mystery song plays. You do not see the title or the year.',
    color: 'var(--era-80)',
    tilt: '-3deg',
  },
  {
    title: 'Place',
    text: 'Put it in the right gap on your timeline, before or after your other songs.',
    color: 'var(--era-70)',
    tilt: '1.5deg',
  },
  {
    title: 'Collect',
    text: 'Correct? You keep the card. The first full timeline wins.',
    color: 'var(--era-90)',
    tilt: '-1.5deg',
  },
]

export function HowToPlaySteps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {STEPS.map(({ title, text, color, tilt }, index) => (
        <li
          key={title}
          className="rounded-3xl p-5 text-left text-ink shadow-[0_6px_0_#17133a40] sm:rotate-(--tilt)"
          style={{ backgroundColor: color, '--tilt': tilt }}
        >
          <h2 className="font-display text-3xl">
            {index + 1}. {title}
          </h2>
          <p className="mt-1 font-bold leading-snug">{text}</p>
        </li>
      ))}
    </ol>
  )
}

const COIN_RULES = [
  ['1 coin', 'Skip a song that you do not know.'],
  [
    '1 coin',
    'Bet on another gap when it is not your turn. If the player is wrong and you are right, you win the card.',
  ],
  [`${TRADE_COST} coins`, 'Buy the next card. It goes to the right place.'],
  ['+1 coin', 'Name the song and the artist before the reveal.'],
]

export function Rules() {
  return (
    <div className="space-y-4 text-lg leading-snug">
      <ol className="list-decimal space-y-2 pl-6 marker:font-display">
        {STEPS.map(({ title, text }) => (
          <li key={title}>
            <strong>{title}.</strong> {text}
          </li>
        ))}
      </ol>
      <h3 className="font-display text-2xl">Coins</h3>
      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2">
        {COIN_RULES.map(([cost, text]) => (
          <div key={text} className="contents">
            <dt className="whitespace-nowrap rounded-lg bg-primary px-2 font-display">
              {cost}
            </dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
