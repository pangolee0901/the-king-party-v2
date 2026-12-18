import { useEffect, useState } from 'react';
import { sanitizeRoomCode } from './lib/sync';
import type { RoomPlayMode } from './types/game';
import { LandingView } from './views/LandingView';
import { PlayerView } from './views/PlayerView';
import { TvView } from './views/TvView';

interface RouteParams {
  roomCode: string;
  view: 'landing' | 'tv' | 'player';
  partyTitle: string;
  teamCount: 2 | 3 | 4;
  playMode: RoomPlayMode;
}

function parseUrlParams(): RouteParams {
  if (typeof window === 'undefined') {
    return { roomCode: '', view: 'landing', partyTitle: '今夜無醉不歸派對局', teamCount: 2, playMode: 'vote' };
  }
  const sp = new URLSearchParams(window.location.search);
  const roomCode = sanitizeRoomCode(sp.get('room'));
  const rawView = sp.get('view');
  const view: RouteParams['view'] =
    roomCode && rawView === 'tv' ? 'tv' : roomCode && rawView === 'player' ? 'player' : 'landing';
  const partyTitle = sp.get('title') || '今夜無醉不歸派對局';
  const rawTeams = Number(sp.get('teams'));
  const teamCount: 2 | 3 | 4 = rawTeams === 3 ? 3 : rawTeams === 4 ? 4 : 2;
  const playMode: RoomPlayMode = sp.get('mode') === 'direct' ? 'direct' : 'vote';
  return { roomCode, view, partyTitle, teamCount, playMode };
}

export default function App() {
  const [route, setRoute] = useState<RouteParams>(() => parseUrlParams());

  useEffect(() => {
    const onPop = () => setRoute(parseUrlParams());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: RouteParams) => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams();
      if (next.view !== 'landing' && next.roomCode) {
        sp.set('room', next.roomCode);
        sp.set('view', next.view);
        if (next.view === 'tv' && next.partyTitle) {
          sp.set('title', next.partyTitle);
          sp.set('teams', String(next.teamCount));
          if (next.playMode === 'direct') {
            sp.set('mode', 'direct');
          }
        }
      }
      const qs = sp.toString();
      const targetUrl = qs ? `/?${qs}` : '/';
      window.history.pushState(null, '', targetUrl);
    }
    setRoute(next);
  };

  if (route.view === 'tv' && route.roomCode) {
    return (
      <TvView
        roomCode={route.roomCode}
        initialPartyTitle={route.partyTitle}
        initialTeamCount={route.teamCount}
        initialPlayMode={route.playMode}
        onBackHome={() =>
          navigate({ roomCode: '', view: 'landing', partyTitle: '今夜無醉不歸派對局', teamCount: 2, playMode: 'vote' })
        }
      />
    );
  }

  if (route.view === 'player' && route.roomCode) {
    return (
      <PlayerView
        roomCode={route.roomCode}
        onBackHome={() =>
          navigate({ roomCode: '', view: 'landing', partyTitle: '今夜無醉不歸派對局', teamCount: 2, playMode: 'vote' })
        }
      />
    );
  }

  return (
    <LandingView
      onEnterRoom={(roomCode, view, partyTitle = '今夜無醉不歸派對局', teamCount = 2, playMode = 'vote') =>
        navigate({ roomCode, view, partyTitle, teamCount, playMode })
      }
    />
  );
}
