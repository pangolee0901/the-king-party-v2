import type { PlayerAction, RoomState } from '../../../types/game';
import {
  PlayerDpAuctionControls,
  PlayerDpIndianControls,
  PlayerDpRaceControls,
  PlayerDpVirusControls,
} from './PlayerDevilsPlanGames';
import {
  PlayerBombControls,
  PlayerKingsCupControls,
  PlayerNhieControls,
  PlayerRideTheBusControls,
  PlayerTabooControls,
} from './PlayerDrinkingGames';
import { PlayerDuelControls, PlayerWheelControls } from './PlayerDuelWheelGames';
import {
  PlayerBlind10Controls,
  PlayerHeadsUpControls,
  PlayerSongQuizControls,
} from './PlayerInteractiveGames';
import {
  PlayerCardPartyControls,
  PlayerColorSnapControls,
  PlayerDrawFriendsControls,
  PlayerIntroSongControls,
  PlayerMemoryPokerControls,
  PlayerPropTeamControls,
} from './PlayerNewGames';
import { PlayerMesclaControls } from './PlayerMesclaControls';
import { PlayerTaikoControls } from './PlayerTaikoControls';
import {
  PlayerDecibelSniperControls,
  PlayerDontLaughControls,
  PlayerFaceMimicControls,
  PlayerHoleWallControls,
  PlayerLongNoteControls,
  PlayerReverseVoiceControls,
  PlayerSteadyHandControls,
} from './PlayerSensorGames';

interface PlayerActiveGameControlsProps {
  state: RoomState;
  playerId: string;
  sendAction: (action: PlayerAction) => Promise<void>;
}

export function PlayerActiveGameControls({ state, playerId, sendAction }: PlayerActiveGameControlsProps) {
  const g = state.activeGame;
  if (!g) return null;

  switch (g.gameId) {
    case 'taboo':
      return <PlayerTabooControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'kingscup':
      return <PlayerKingsCupControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'bomb':
      return <PlayerBombControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'nhie':
      return <PlayerNhieControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'card_ridethebus':
      return <PlayerRideTheBusControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'card_slap':
    case 'card_horse':
    case 'card_pyramid':
    case 'card_liar':
    case 'card_killer':
      return <PlayerCardPartyControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'headsup':
      return <PlayerHeadsUpControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'intro_song':
      return <PlayerIntroSongControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'draw_friends':
      return <PlayerDrawFriendsControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'color_snap':
      return <PlayerColorSnapControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'hole_wall':
      return <PlayerHoleWallControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'mescla_board':
      return <PlayerMesclaControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'taiko_drum':
      return <PlayerTaikoControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'face_mimic':
      return <PlayerFaceMimicControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'reverse_voice':
      return <PlayerReverseVoiceControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'long_note':
      return <PlayerLongNoteControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'decibel_sniper':
      return <PlayerDecibelSniperControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dont_laugh':
      return <PlayerDontLaughControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'steady_hand':
      return <PlayerSteadyHandControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'songquiz':
      return <PlayerSongQuizControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'blind10':
      return <PlayerBlind10Controls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dp_memory_poker':
      return <PlayerMemoryPokerControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dp_virus':
      return <PlayerDpVirusControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dp_indian':
      return <PlayerDpIndianControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dp_auction':
      return <PlayerDpAuctionControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'dp_race':
      return <PlayerDpRaceControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'duel':
      return <PlayerDuelControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'wheel':
      return <PlayerWheelControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
    case 'tb_cuppyramid':
    case 'tb_cardpass':
    case 'tb_cupblow':
    case 'tb_cardtower':
    case 'tb_spoons':
    case 'tb_pokerteam':
      return <PlayerPropTeamControls state={state} game={g} playerId={playerId} sendAction={sendAction} />;
  }
}
