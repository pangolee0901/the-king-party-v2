import type { PlayerAction, RoomState } from '../../../types/game';
import {
  TvDpAuctionStage,
  TvDpIndianStage,
  TvDpRaceStage,
  TvDpVirusStage,
} from './TvDevilsPlanGames';
import {
  TvBombStage,
  TvKingsCupStage,
  TvNhieStage,
  TvRideTheBusStage,
  TvTabooStage,
} from './TvDrinkingGames';
import { TvDuelStage, TvWheelStage } from './TvDuelWheelGames';
import {
  TvBlind10Stage,
  TvHeadsUpStage,
  TvSongQuizStage,
} from './TvInteractiveGames';
import {
  TvCardPartyStage,
  TvColorSnapStage,
  TvDrawFriendsStage,
  TvIntroSongStage,
  TvMemoryPokerStage,
  TvPropTeamStage,
} from './TvNewGames';
import { TvMesclaStage } from './TvMesclaStage';
import { TvTaikoStage } from './TvTaikoStage';
import {
  TvDecibelSniperStage,
  TvDontLaughStage,
  TvFaceMimicStage,
  TvHoleWallStage,
  TvLongNoteStage,
  TvReverseVoiceStage,
  TvSteadyHandStage,
} from './TvSensorGames';

interface TvActiveGameStageProps {
  state: RoomState;
  dispatch: (action: PlayerAction) => void;
}

export function TvActiveGameStage({ state, dispatch }: TvActiveGameStageProps) {
  const g = state.activeGame;
  if (!g) return null;

  switch (g.gameId) {
    case 'taboo':
      return <TvTabooStage state={state} game={g} dispatch={dispatch} />;
    case 'kingscup':
      return <TvKingsCupStage state={state} game={g} dispatch={dispatch} />;
    case 'bomb':
      return <TvBombStage state={state} game={g} dispatch={dispatch} />;
    case 'nhie':
      return <TvNhieStage state={state} game={g} dispatch={dispatch} />;
    case 'card_ridethebus':
      return <TvRideTheBusStage state={state} game={g} dispatch={dispatch} />;
    case 'card_slap':
    case 'card_horse':
    case 'card_pyramid':
    case 'card_liar':
    case 'card_killer':
      return <TvCardPartyStage state={state} game={g} dispatch={dispatch} />;
    case 'headsup':
      return <TvHeadsUpStage state={state} game={g} dispatch={dispatch} />;
    case 'intro_song':
      return <TvIntroSongStage state={state} game={g} dispatch={dispatch} />;
    case 'draw_friends':
      return <TvDrawFriendsStage state={state} game={g} dispatch={dispatch} />;
    case 'color_snap':
      return <TvColorSnapStage state={state} game={g} dispatch={dispatch} />;
    case 'hole_wall':
      return <TvHoleWallStage state={state} game={g} dispatch={dispatch} />;
    case 'mescla_board':
      return <TvMesclaStage state={state} game={g} dispatch={dispatch} />;
    case 'taiko_drum':
      return <TvTaikoStage state={state} game={g} dispatch={dispatch} />;
    case 'face_mimic':
      return <TvFaceMimicStage state={state} game={g} dispatch={dispatch} />;
    case 'reverse_voice':
      return <TvReverseVoiceStage state={state} game={g} dispatch={dispatch} />;
    case 'long_note':
      return <TvLongNoteStage state={state} game={g} dispatch={dispatch} />;
    case 'decibel_sniper':
      return <TvDecibelSniperStage state={state} game={g} dispatch={dispatch} />;
    case 'dont_laugh':
      return <TvDontLaughStage state={state} game={g} dispatch={dispatch} />;
    case 'steady_hand':
      return <TvSteadyHandStage state={state} game={g} dispatch={dispatch} />;
    case 'songquiz':
      return <TvSongQuizStage state={state} game={g} dispatch={dispatch} />;
    case 'blind10':
      return <TvBlind10Stage state={state} game={g} dispatch={dispatch} />;
    case 'dp_memory_poker':
      return <TvMemoryPokerStage state={state} game={g} dispatch={dispatch} />;
    case 'dp_virus':
      return <TvDpVirusStage state={state} game={g} dispatch={dispatch} />;
    case 'dp_indian':
      return <TvDpIndianStage state={state} game={g} dispatch={dispatch} />;
    case 'dp_auction':
      return <TvDpAuctionStage state={state} game={g} dispatch={dispatch} />;
    case 'dp_race':
      return <TvDpRaceStage state={state} game={g} dispatch={dispatch} />;
    case 'duel':
      return <TvDuelStage state={state} game={g} dispatch={dispatch} />;
    case 'wheel':
      return <TvWheelStage state={state} game={g} dispatch={dispatch} />;
    case 'tb_cuppyramid':
    case 'tb_cardpass':
    case 'tb_cupblow':
    case 'tb_cardtower':
    case 'tb_spoons':
    case 'tb_pokerteam':
      return <TvPropTeamStage state={state} game={g} dispatch={dispatch} />;
  }
}
