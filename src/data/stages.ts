/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Stage } from '../types';

export const TOURNAMENT_STAGES: Stage[] = [
  {
    id: 1,
    name: 'ステージ1：エミレーツ・コロシアム',
    opponent: 'アーセナルFC (RED)',
    difficulty: 'Easy',
    difficultyJa: 'イージー (初音級)',
    opponentColor: '#ff1744',
    opponentAccent: '#ffffff',
    enemySpeed: 2.1,
    bgmName: '千本桜 (Synthesizer Style)',
    bgmStyle: 'Senbonzakura',
    bpm: 135,
    targetScore: 3,
    timeLimit: 45,
    description: 'まずは肩慣らし！和風サイバーなピッチでアーセナルを相手にキックオフ。サビのリズムを掴んでマジカルシュートを叩き込もう！',
    bannerColor: 'from-cyan-950 via-cyan-800 to-red-950'
  },
  {
    id: 2,
    name: 'ステージ2：ポッピ・スタジアム',
    opponent: 'バルセロナ・エレクトロ',
    difficulty: 'Medium',
    difficultyJa: 'ノーマル (ネギ級)',
    opponentColor: '#00e5ff',
    opponentAccent: '#e040fb',
    enemySpeed: 2.8,
    bgmName: 'ぽっぴっぽー (Vegetable Chiptune)',
    bgmStyle: 'PoPiPo',
    bpm: 145,
    targetScore: 4,
    timeLimit: 50,
    description: '少しすばしっこくなった敵選手！元気いっぱいの電子野菜ジュースのリズムに乗せて、パスワークと高速なドリブルで相手防衛を突破せよ！',
    bannerColor: 'from-cyan-950 via-teal-800 to-amber-950'
  },
  {
    id: 3,
    name: 'ステージ3：トワイライト・アリーナ',
    opponent: 'レアル・マドリード・シンセ',
    difficulty: 'Hard',
    difficultyJa: 'ハード (メルト級)',
    opponentColor: '#ffffff',
    opponentAccent: '#00e5ff',
    enemySpeed: 3.4,
    bgmName: 'メルト (Sweet Love Chord)',
    bgmStyle: 'Melt',
    bpm: 155,
    targetScore: 5,
    timeLimit: 60,
    description: '本格的な大勝負！敵は容赦のないタックルを仕掛けてきます。美しい旋律のメルトのリズムに合わせ、華麗なターンスピンでディフェンダーを置き去りに！',
    bannerColor: 'from-cyan-950 via-fuchsia-800 to-blue-950'
  },
  {
    id: 4,
    name: 'ファイナル：マジカル・ドーム 2026',
    opponent: 'ワールド・マエストロ・スターズ',
    difficulty: 'MikuMiku',
    difficultyJa: 'ミクミク級 (最恐！)',
    opponentColor: '#d500f9',
    opponentAccent: '#ffff00',
    enemySpeed: 4.2,
    bgmName: '初音ミクの激唱 (Hyper Rapid Core)',
    bgmStyle: 'Gekisho',
    bpm: 180,
    targetScore: 5,
    timeLimit: 60,
    description: '最終決戦！超高速180BPMの激唱リズムがピッチに吹き荒れる！敵は超人的なスピードでボールを強奪しに来るぞ。サビの無限マジカル連射で伝説となれ！',
    bannerColor: 'from-cyan-950 via-indigo-900 to-purple-950'
  }
];
