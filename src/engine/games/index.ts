import type { GameId, RoomState } from '../../types/game';
import {
  initDecibelSniper,
  initDontLaugh,
  initLongNote,
  initReverseVoice,
  initSteadyHand,
  reduceDecibelSniper,
  reduceDontLaugh,
  reduceLongNote,
  reduceReverseVoice,
  reduceSteadyHand,
  tickDecibelSniper,
  tickDontLaugh,
  tickLongNote,
  tickSteadyHand,
} from './audioGyroGames';
import {
  initFaceMimic,
  initHoleWall,
  reduceFaceMimic,
  reduceHoleWall,
  tickFaceMimic,
  tickHoleWall,
} from './cameraGames';
import {
  initCardParty,
  reduceCardParty,
  tickCardParty,
} from './cardPartyGames';
import {
  initColorSnap,
  reduceColorSnap,
  tickColorSnap,
} from './colorSnapGame';
import {
  initDpAuction,
  initDpIndian,
  initDpRace,
  initDpVirus,
  reduceDpAuction,
  reduceDpIndian,
  reduceDpRace,
  reduceDpVirus,
  tickDpAuction,
  tickDpIndian,
  tickDpRace,
  tickDpVirus,
} from './devilsPlanGames';
import {
  initDrawFriends,
  reduceDrawFriends,
  tickDrawFriends,
} from './drawFriendsGame';
import {
  initBomb,
  initKingsCup,
  initNhie,
  initRideTheBus,
  initTaboo,
  reduceBomb,
  reduceKingsCup,
  reduceNhie,
  reduceRideTheBus,
  reduceTaboo,
  tickBomb,
  tickKingsCup,
  tickNhie,
  tickRideTheBus,
  tickTaboo,
} from './drinkingGames';
import {
  initDuel,
  initWheel,
  reduceDuel,
  reduceWheel,
  tickDuel,
  tickWheel,
} from './duelWheelGames';
import {
  initBlind10,
  initHeadsUp,
  initSongQuiz,
  reduceBlind10,
  reduceHeadsUp,
  reduceSongQuiz,
  tickBlind10,
  tickHeadsUp,
  tickSongQuiz,
} from './interactiveGames';
import {
  initIntroSong,
  reduceIntroSong,
  tickIntroSong,
} from './introSongGame';
import {
  initDpMemoryPoker,
  reduceDpMemoryPoker,
  tickDpMemoryPoker,
} from './memoryPokerGame';
import {
  initMesclaBoard,
  reduceMesclaBoard,
  tickMesclaBoard,
} from './mesclaGame';
import {
  initPropTeam,
  reducePropTeam,
  tickPropTeam,
} from './propTeamGames';
import {
  initTaikoDrum,
  reduceTaikoDrum,
  tickTaikoDrum,
} from './taikoGame';

export function initActiveGame(gameId: GameId, state: RoomState, now: number): RoomState {
  switch (gameId) {
    case 'taboo':
      return initTaboo(state, now);
    case 'kingscup':
      return initKingsCup(state, now);
    case 'bomb':
      return initBomb(state, now);
    case 'nhie':
      return initNhie(state, now);
    case 'card_ridethebus':
      return initRideTheBus(state, now);
    case 'card_slap':
    case 'card_horse':
    case 'card_pyramid':
    case 'card_liar':
    case 'card_killer':
      return initCardParty(gameId, state, now);
    case 'color_snap':
      return initColorSnap(state, now);
    case 'hole_wall':
      return initHoleWall(state, now);
    case 'mescla_board':
      return initMesclaBoard(state, now);
    case 'taiko_drum':
      return initTaikoDrum(state, now);
    case 'face_mimic':
      return initFaceMimic(state, now);
    case 'reverse_voice':
      return initReverseVoice(state, now);
    case 'long_note':
      return initLongNote(state, now);
    case 'decibel_sniper':
      return initDecibelSniper(state, now);
    case 'dont_laugh':
      return initDontLaugh(state, now);
    case 'steady_hand':
      return initSteadyHand(state, now);
    case 'headsup':
      return initHeadsUp(state, now);
    case 'intro_song':
      return initIntroSong(state, now);
    case 'draw_friends':
      return initDrawFriends(state, now);
    case 'songquiz':
      return initSongQuiz(state, now);
    case 'blind10':
      return initBlind10(state, now);
    case 'dp_memory_poker':
      return initDpMemoryPoker(state, now);
    case 'dp_virus':
      return initDpVirus(state, now);
    case 'dp_indian':
      return initDpIndian(state, now);
    case 'dp_auction':
      return initDpAuction(state, now);
    case 'dp_race':
      return initDpRace(state, now);
    case 'duel':
      return initDuel(state, now);
    case 'wheel':
      return initWheel(state, now);
    case 'tb_cuppyramid':
    case 'tb_cardpass':
    case 'tb_cupblow':
    case 'tb_cardtower':
    case 'tb_spoons':
    case 'tb_pokerteam':
      return initPropTeam(gameId, state, now);
  }
}

export function reduceActiveGame(
  state: RoomState,
  playerId: string,
  gameId: GameId,
  op: string,
  payload: Record<string, unknown>,
  now: number,
): RoomState {
  const g = state.activeGame;
  if (!g || g.gameId !== gameId) return state;

  switch (g.gameId) {
    case 'taboo':
      return reduceTaboo(state, g, playerId, op, payload, now);
    case 'kingscup':
      return reduceKingsCup(state, g, playerId, op, payload, now);
    case 'bomb':
      return reduceBomb(state, g, playerId, op, payload, now);
    case 'nhie':
      return reduceNhie(state, g, playerId, op, payload, now);
    case 'card_ridethebus':
      return reduceRideTheBus(state, g, playerId, op, payload, now);
    case 'card_slap':
    case 'card_horse':
    case 'card_pyramid':
    case 'card_liar':
    case 'card_killer':
      return reduceCardParty(state, g, playerId, op, payload, now);
    case 'color_snap':
      return reduceColorSnap(state, g, playerId, op, payload, now);
    case 'hole_wall':
      return reduceHoleWall(state, g, playerId, op, payload, now);
    case 'mescla_board':
      return reduceMesclaBoard(state, g, playerId, op, payload, now);
    case 'taiko_drum':
      return reduceTaikoDrum(state, g, playerId, op, payload, now);
    case 'face_mimic':
      return reduceFaceMimic(state, g, playerId, op, payload, now);
    case 'reverse_voice':
      return reduceReverseVoice(state, g, playerId, op, payload, now);
    case 'long_note':
      return reduceLongNote(state, g, playerId, op, payload, now);
    case 'decibel_sniper':
      return reduceDecibelSniper(state, g, playerId, op, payload, now);
    case 'dont_laugh':
      return reduceDontLaugh(state, g, playerId, op, payload, now);
    case 'steady_hand':
      return reduceSteadyHand(state, g, playerId, op, payload, now);
    case 'headsup':
      return reduceHeadsUp(state, g, playerId, op, payload, now);
    case 'intro_song':
      return reduceIntroSong(state, g, playerId, op, payload, now);
    case 'draw_friends':
      return reduceDrawFriends(state, g, playerId, op, payload, now);
    case 'songquiz':
      return reduceSongQuiz(state, g, playerId, op, payload, now);
    case 'blind10':
      return reduceBlind10(state, g, playerId, op, payload, now);
    case 'dp_memory_poker':
      return reduceDpMemoryPoker(state, g, playerId, op, payload, now);
    case 'dp_virus':
      return reduceDpVirus(state, g, playerId, op, payload, now);
    case 'dp_indian':
      return reduceDpIndian(state, g, playerId, op, payload, now);
    case 'dp_auction':
      return reduceDpAuction(state, g, playerId, op, payload, now);
    case 'dp_race':
      return reduceDpRace(state, g, playerId, op, payload, now);
    case 'duel':
      return reduceDuel(state, g, playerId, op, payload, now);
    case 'wheel':
      return reduceWheel(state, g, playerId, op, payload, now);
    case 'tb_cuppyramid':
    case 'tb_cardpass':
    case 'tb_cupblow':
    case 'tb_cardtower':
    case 'tb_spoons':
    case 'tb_pokerteam':
      return reducePropTeam(state, g, playerId, op, payload, now);
  }
}

export function tickActiveGame(state: RoomState, now: number): RoomState {
  const g = state.activeGame;
  if (!g) return state;

  switch (g.gameId) {
    case 'taboo':
      return tickTaboo(state, g, now);
    case 'kingscup':
      return tickKingsCup(state, g, now);
    case 'bomb':
      return tickBomb(state, g, now);
    case 'nhie':
      return tickNhie(state, g, now);
    case 'card_ridethebus':
      return tickRideTheBus(state, g, now);
    case 'card_slap':
    case 'card_horse':
    case 'card_pyramid':
    case 'card_liar':
    case 'card_killer':
      return tickCardParty(state);
    case 'color_snap':
      return tickColorSnap(state, g, now);
    case 'hole_wall':
      return tickHoleWall(state, g, now);
    case 'mescla_board':
      return tickMesclaBoard(state, g, now);
    case 'taiko_drum':
      return tickTaikoDrum(state, g, now);
    case 'face_mimic':
      return tickFaceMimic(state, g, now);
    case 'reverse_voice':
      return state;
    case 'long_note':
      return tickLongNote(state, g, now);
    case 'decibel_sniper':
      return tickDecibelSniper(state, g, now);
    case 'dont_laugh':
      return tickDontLaugh(state, g, now);
    case 'steady_hand':
      return tickSteadyHand(state, g, now);
    case 'headsup':
      return tickHeadsUp(state, g, now);
    case 'intro_song':
      return tickIntroSong(state, g, now);
    case 'draw_friends':
      return tickDrawFriends(state, g, now);
    case 'songquiz':
      return tickSongQuiz(state, g, now);
    case 'blind10':
      return tickBlind10(state, g, now);
    case 'dp_memory_poker':
      return tickDpMemoryPoker(state, g, now);
    case 'dp_virus':
      return tickDpVirus(state, g, now);
    case 'dp_indian':
      return tickDpIndian(state, g, now);
    case 'dp_auction':
      return tickDpAuction(state, g, now);
    case 'dp_race':
      return tickDpRace(state, g, now);
    case 'duel':
      return tickDuel(state, g, now);
    case 'wheel':
      return tickWheel(state, g, now);
    case 'tb_cuppyramid':
    case 'tb_cardpass':
    case 'tb_cupblow':
    case 'tb_cardtower':
    case 'tb_spoons':
    case 'tb_pokerteam':
      return tickPropTeam(state, g, now);
  }
}
