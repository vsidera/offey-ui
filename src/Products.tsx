import { Award, CalendarDays, ChartColumn, Trophy } from 'lucide-react'
import { SignalWaves } from './Illustrations'

const leaderboard = [
  { player: '0712 *** 482', prize: 10000, score: 9840 },
  { player: '0724 *** 916', prize: 7500, score: 9620 },
  { player: '0113 *** 205', prize: 5000, score: 9450 },
  { player: '0798 *** 637', prize: 3000, score: 8910 },
  { player: '0745 *** 351', prize: 2000, score: 8750 },
  { player: '0706 *** 824', prize: 1000, score: 8320 },
]

const winners = [
  { player: '0722 *** 164', prize: 10000 },
  { player: '0115 *** 783', prize: 10000 },
  { player: '0718 *** 529', prize: 7500 },
]

// Oldest to newest, excluding the current partial month.
const rewards = [1240, 1680, 2180]
const total = rewards.reduce((sum, count) => sum + count, 0)
const scaleMax = Math.ceil(Math.max(...rewards) / 500) * 500
const number = new Intl.NumberFormat('en-GB')

function monthLabel(today: Date, monthsAgo: number, month: 'short' | 'long' = 'short') {
  const date = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1)
  return date.toLocaleDateString('en-GB', { month, year: 'numeric' })
}

function ProductBanner({ title, period }: { title: string, period: string }) {
  return (
    <div className="card banner">
      <SignalWaves />
      <h1>{title}</h1>
      <p>{period} · Sample data</p>
    </div>
  )
}

export function Games() {
  const today = new Date()
  return (
    <main>
      <ProductBanner title="Games" period={monthLabel(today, 0)} />
      <div className="results games">
        <section className="card result" aria-labelledby="leaderboard">
          <h2 id="leaderboard"><span><Trophy /></span>Leaderboard</h2>
          <table className="leaderboard" aria-labelledby="leaderboard">
            <thead>
              <tr><th scope="col">Player</th><th scope="col">Prize (KES)</th><th scope="col">Score</th></tr>
            </thead>
            <tbody>
              {leaderboard.map(({ player, prize, score }, index) => (
                <tr key={player}>
                  <th scope="row"><span className="rank">{index + 1}</span>{player}</th>
                  <td>{number.format(prize)}</td>
                  <td>{number.format(score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card result winners" aria-labelledby="winners">
          <h2 id="winners"><span><Award /></span>Previous winners</h2>
          <ul>
            {winners.map(({ player, prize }, index) => (
              <li key={player}>
                <span className="avatar" aria-hidden="true"><CalendarDays /></span>
                <div>{monthLabel(today, index + 1, 'long')}<small>{player}</small></div>
                <strong>KES {number.format(prize)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}

export function DataRewards() {
  const today = new Date()
  return (
    <main>
      <ProductBanner title="Total rewards" period="Last 3 months" />
      <section className="card result rewards" aria-labelledby="rewards">
        <h2 id="rewards"><span><ChartColumn /></span>Monthly rewards</h2>
        <figure>
          <figcaption><strong>{number.format(total)}</strong> rewards in total</figcaption>
          <div className="plot">
            <div aria-hidden="true" className="scale">
              {[5, 4, 3, 2, 1, 0].map(tick => <div key={tick}><span>{number.format(tick * scaleMax / 5)}</span></div>)}
            </div>
            <ul className="columns">
              {rewards.map((count, index) => {
                const month = monthLabel(today, rewards.length - index)
                return (
                  <li key={month}>
                    <span>{month}</span>
                    <strong style={{ height: count / scaleMax * 100 + '%' }}>{number.format(count)}</strong>
                  </li>
                )
              })}
            </ul>
          </div>
        </figure>
      </section>
    </main>
  )
}
