import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createInitialRoomState,
  processRoomAction,
  processRoomTick,
} from '../engine/roomReducer';
import { soundEngine } from '../lib/audio';
import {
  createRoomTransport,
  makeId,
  type TransportStatus,
} from '../lib/sync';
import type { ActionEnvelope, PlayerAction, RoomPlayMode, RoomState } from '../types/game';

const HOST_ID_KEY = 'nightroom_tv_host_id';
function getOrCreateHostId(): string {
  try {
    let id = sessionStorage.getItem(HOST_ID_KEY);
    if (!id) {
      id = makeId('tv');
      sessionStorage.setItem(HOST_ID_KEY, id);
    }
    return id;
  } catch {
    return makeId('tv');
  }
}

function getOrCreatePlayerId(roomCode: string): string {
  const key = `nightroom_player_${roomCode}`;
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = makeId('p');
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return makeId('p');
  }
}

export function useTvEngine(
  roomCode: string,
  partyTitle: string,
  teamCount: 2 | 3 | 4,
  playMode: RoomPlayMode = 'vote',
) {
  const [state, setState] = useState<RoomState>(() =>
    createInitialRoomState(roomCode, partyTitle, teamCount, Date.now(), playMode),
  );
  const [status, setStatus] = useState<TransportStatus>('connecting');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [transportMode, setTransportMode] = useState<'supabase' | 'local'>('local');

  const stateRef = useRef<RoomState>(state);
  const processedActionsRef = useRef<Set<string>>(new Set());
  const hostIdRef = useRef<string>(getOrCreateHostId());
  const transportRef = useRef<ReturnType<typeof createRoomTransport> | null>(null);
  const lastSoundIdRef = useRef<string>('');
  const lastHeartbeatTickRef = useRef<number>(0);

  const commitState = useCallback(
    (nextState: RoomState) => {
      if (nextState === stateRef.current) return;
      const stamped: RoomState = {
        ...nextState,
        version: stateRef.current.version + 1,
      };
      stateRef.current = stamped;
      setState(stamped);

      if (stamped.soundCue && stamped.soundCue.id !== lastSoundIdRef.current) {
        lastSoundIdRef.current = stamped.soundCue.id;
        soundEngine.playCue(stamped.soundCue.cue);
      }

      if (stamped.mcLine?.id) {
        soundEngine.speakMc(stamped.mcLine.id, stamped.mcLine.text);
      }

      void transportRef.current?.saveRoomState(stamped, hostIdRef.current);
    },
    [],
  );

  useEffect(() => {
    const transport = createRoomTransport(roomCode);
    transportRef.current = transport;
    setTransportMode(transport.mode);
    processedActionsRef.current.clear();

    let cancelled = false;

    void transport.loadRoomState().then((existing) => {
      if (cancelled) return;
      if (existing && existing.roomCode === roomCode) {
        stateRef.current = existing;
        setState(existing);
        if (existing.mcLine?.id) {
          soundEngine.speakMc(existing.mcLine.id, existing.mcLine.text);
        }
        void transport.saveRoomState(existing, hostIdRef.current);
      } else {
        const fresh = createInitialRoomState(roomCode, partyTitle, teamCount, Date.now(), playMode);
        stateRef.current = fresh;
        setState(fresh);
        if (fresh.mcLine?.id) {
          soundEngine.speakMc(fresh.mcLine.id, fresh.mcLine.text);
        }
        void transport.saveRoomState(fresh, hostIdRef.current);
      }
    });

    const unsub = transport.subscribeAsTv({
      onAction: (envelope: ActionEnvelope) => {
        if (processedActionsRef.current.has(envelope.actionId)) return;
        processedActionsRef.current.add(envelope.actionId);
        const next = processRoomAction(stateRef.current, envelope, Date.now());
        commitState(next);
      },
      onPresenceChange: setOnlineCount,
      onStatusChange: setStatus,
    });

    let tickParity = 0;
    const tickInterval = window.setInterval(() => {
      const now = Date.now();
      const cur = stateRef.current;
      tickParity = (tickParity + 1) % 2;

      // Only run 250ms high-frequency ticks during mescla_board; other games keep 500ms cadence
      if (cur.activeGame?.gameId !== 'mescla_board' && tickParity !== 0) {
        return;
      }

      // Play bomb heartbeat SFX locally on TV when ticking
      if (cur.activeGame?.gameId === 'bomb' && cur.activeGame.status === 'TICKING' && cur.activeGame.explodeAt && cur.activeGame.startedAt) {
        const total = Math.max(1000, cur.activeGame.explodeAt - cur.activeGame.startedAt);
        const remaining = Math.max(0, cur.activeGame.explodeAt - now);
        const progress = 1 - remaining / total;
        const intervalMs = Math.max(260, 1000 - progress * 740);
        if (now - lastHeartbeatTickRef.current >= intervalMs) {
          lastHeartbeatTickRef.current = now;
          soundEngine.playHeartbeat(progress);
        }
      }

      const next = processRoomTick(cur, now);
      if (next !== cur) {
        commitState(next);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearInterval(tickInterval);
      unsub();
    };
  }, [roomCode, partyTitle, teamCount, playMode, commitState]);

  const dispatchHostAction = useCallback(
    (action: PlayerAction, actorId = 'tv_system') => {
      const envelope: ActionEnvelope = {
        actionId: makeId('tvact'),
        roomCode,
        playerId: actorId,
        createdAt: Date.now(),
        action,
      };
      processedActionsRef.current.add(envelope.actionId);
      const next = processRoomAction(stateRef.current, envelope, Date.now());
      commitState(next);
    },
    [roomCode, commitState],
  );

  return {
    state,
    status,
    onlineCount,
    transportMode,
    dispatchHostAction,
  };
}

export function usePlayerClient(roomCode: string) {
  const [playerId] = useState<string>(() => getOrCreatePlayerId(roomCode));
  const [state, setState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<TransportStatus>('connecting');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [transportMode, setTransportMode] = useState<'supabase' | 'local'>('local');
  const transportRef = useRef<ReturnType<typeof createRoomTransport> | null>(null);

  useEffect(() => {
    const transport = createRoomTransport(roomCode);
    transportRef.current = transport;
    setTransportMode(transport.mode);

    const unsub = transport.subscribeAsPlayer(playerId, {
      onState: (next) => setState(next),
      onPresenceChange: setOnlineCount,
      onStatusChange: setStatus,
    });

    return () => {
      unsub();
    };
  }, [roomCode, playerId]);

  const sendAction = useCallback(
    async (action: PlayerAction) => {
      const envelope: ActionEnvelope = {
        actionId: makeId('act'),
        roomCode,
        playerId,
        createdAt: Date.now(),
        action,
      };
      await transportRef.current?.sendAction(envelope);
    },
    [roomCode, playerId],
  );

  return {
    playerId,
    state,
    status,
    onlineCount,
    transportMode,
    sendAction,
  };
}
