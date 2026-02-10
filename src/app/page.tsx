import Link from 'next/link';

export default function Home() {
  return (
    <div className="space-y-16 py-8">
      {/* Hero */}
      <section className="text-center space-y-6">
        <h1 className="text-5xl sm:text-6xl font-extrabold">
          <span className="bg-gradient-to-r from-green-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
            Mock Season League
          </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Simulate a full NFL season with friends. Make prediction bets with virtual points.
          Watch upsets unfold, track standings, and crown a champion.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/auth/signup" className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl text-lg font-semibold transition shadow-lg shadow-green-900/30">
            Get Started Free
          </Link>
          <Link href="/auth/signin" className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-xl text-lg font-semibold transition border border-gray-700">
            Sign In
          </Link>
        </div>
        <p className="text-sm text-yellow-500 font-medium">Virtual points only. No real money. For fun with friends.</p>
      </section>

      {/* How it works */}
      <section className="space-y-8">
        <h2 className="text-3xl font-bold text-center">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { step: '1', title: 'Create a Season', desc: 'Set up your mock NFL season with custom rules, chaos levels, and starting points. Get a join code to share.' },
            { step: '2', title: 'Invite Friends', desc: 'Share your join code or invite link. Friends join and receive virtual points to start betting.' },
            { step: '3', title: 'Simulate & Bet', desc: 'Simulate games week by week. Place prediction bets on moneylines, spreads, and more. Climb the leaderboard!' },
          ].map(item => (
            <div key={item.step} className="bg-gray-800 rounded-2xl p-6 border border-gray-700 text-center space-y-3">
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto">{item.step}</div>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="text-gray-400 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="space-y-8">
        <h2 className="text-3xl font-bold text-center">Features</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Full 18-Week Season', desc: 'Complete regular season schedule with all 32 NFL teams' },
            { title: 'Realistic Simulation', desc: 'Weighted probabilities, home field advantage, injuries, weather' },
            { title: 'Chaos Slider', desc: 'Adjust randomness from hyper-realistic to total chaos' },
            { title: '5 Betting Markets', desc: 'Moneyline, spread, over/under, team totals, first to 10' },
            { title: 'Playoffs & Super Bowl', desc: 'Full playoff bracket with conference championships' },
            { title: 'Leaderboards', desc: 'Weekly and overall rankings with ROI tracking' },
            { title: 'Achievements', desc: 'Earn badges for streaks, perfect weeks, underdog picks' },
            { title: 'Game Recaps', desc: 'Auto-generated play-by-play highlights and recap text' },
          ].map(f => (
            <div key={f.title} className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <h3 className="font-semibold text-sm text-green-400">{f.title}</h3>
              <p className="text-xs text-gray-400 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center bg-gradient-to-r from-green-900/30 to-blue-900/30 rounded-2xl p-8 border border-gray-700">
        <h2 className="text-2xl font-bold mb-3">Ready to play?</h2>
        <p className="text-gray-400 mb-6">Create your first mock season in under a minute.</p>
        <Link href="/auth/signup" className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl text-lg font-semibold transition">
          Sign Up Now
        </Link>
      </section>
    </div>
  );
}
