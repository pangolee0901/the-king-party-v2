import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { ActionEnvelope, RoomState } from '../types/game';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL.startsWith('http'));
}

let cachedClient: SupabaseClient | null = null;
function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient && SUPABASE_URL && SUPABASE_ANON_KEY) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      realtime: { params: { eventsPerSecond: 15 } },
    });
  }
  return cachedClient;
}

export function sanitizeRoomCode(raw: string | null | undefined): string {
  const cleaned = (raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 12);
  return cleaned.length >= 3 ? cleaned : '';
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export type TransportStatus = 'connecting' | 'connected' | 'local' | 'error';

export interface RoomTransport {
  mode: 'supabase' | 'local';
  loadRoomState: () => Promise<RoomState | null>;
  saveRoomState: (state: RoomState, hostClientId: string) => Promise<void>;
  sendAction: (envelope: ActionEnvelope) => Promise<void>;
  subscribeAsTv: (handlers: {
    onAction: (envelope: ActionEnvelope) => void;
    onPresenceChange: (count: number) => void;
    onStatusChange: (status: TransportStatus) => void;
  }) => () => void;
  subscribeAsPlayer: (
    playerId: string,
    handlers: {
      onState: (state: RoomState) => void;
      onPresenceChange: (count: number) => void;
      onStatusChange: (status: TransportStatus) => void;
    },
  ) => () => void;
}

/* ==================== LOCAL BROADCAST TRANSPORT ==================== */

const STORAGE_STATE_PREFIX = 'nightroom_state_';
const STORAGE_ACTIONS_PREFIX = 'nightroom_actions_';

interface LocalWireMsg {
  kind: 'STATE_UPDATE' | 'PLAYER_ACTION' | 'REQUEST_STATE' | 'PRESENCE_PING';
  senderId: string;
  state?: RoomState;
  envelope?: ActionEnvelope;
  role?: 'tv' | 'player';
  ts: number;
}

export function readLocalRoomState(roomCode: string): RoomState | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_STATE_PREFIX}${roomCode}`);
    return raw ? (JSON.parse(raw) as RoomState) : null;
  } catch {
    return null;
  }
}

export function listRecentLocalRooms(): { roomCode: string; partyTitle: string; playerCount: number; updatedAt: number }[] {
  const rooms: { roomCode: string; partyTitle: string; playerCount: number; updatedAt: number }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_STATE_PREFIX)) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as RoomState;
        rooms.push({
          roomCode: parsed.roomCode,
          partyTitle: parsed.partyTitle,
          playerCount: Object.keys(parsed.players || {}).length,
          updatedAt: parsed.phaseStartedAt || parsed.createdAt,
        });
      }
    }
  } catch {
    // ignore storage errors
  }
  return rooms.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6);
}

class LocalBroadcastTransport implements RoomTransport {
  public mode: 'local' = 'local';
  private roomCode: string;
  private channel: BroadcastChannel | null = null;
  private clientId = makeId('tab');

  constructor(roomCode: string) {
    this.roomCode = roomCode;
  }

  private getChannel(): BroadcastChannel | null {
    if (typeof BroadcastChannel === 'undefined') return null;
    if (!this.channel) {
      this.channel = new BroadcastChannel(`nightroom_sync_${this.roomCode}`);
    }
    return this.channel;
  }

  public async loadRoomState(): Promise<RoomState | null> {
    return readLocalRoomState(this.roomCode);
  }

  public async saveRoomState(state: RoomState): Promise<void> {
    try {
      localStorage.setItem(`${STORAGE_STATE_PREFIX}${this.roomCode}`, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
    const msg: LocalWireMsg = {
      kind: 'STATE_UPDATE',
      senderId: this.clientId,
      state,
      ts: Date.now(),
    };
    this.getChannel()?.postMessage(msg);
  }

  public async sendAction(envelope: ActionEnvelope): Promise<void> {
    try {
      const key = `${STORAGE_ACTIONS_PREFIX}${this.roomCode}`;
      const existing = JSON.parse(localStorage.getItem(key) || '[]') as ActionEnvelope[];
      const next = [...existing.slice(-49), envelope];
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore
    }
    const msg: LocalWireMsg = {
      kind: 'PLAYER_ACTION',
      senderId: this.clientId,
      envelope,
      ts: Date.now(),
    };
    this.getChannel()?.postMessage(msg);
  }

  public subscribeAsTv(handlers: {
    onAction: (envelope: ActionEnvelope) => void;
    onPresenceChange: (count: number) => void;
    onStatusChange: (status: TransportStatus) => void;
  }): () => void {
    const channel = this.getChannel();
    const peers = new Map<string, number>();
    peers.set(this.clientId, Date.now());
    handlers.onStatusChange('local');
    handlers.onPresenceChange(peers.size);

    const prunePeers = () => {
      const cutoff = Date.now() - 8000;
      for (const [k, ts] of peers.entries()) {
        if (k !== this.clientId && ts < cutoff) peers.delete(k);
      }
      handlers.onPresenceChange(peers.size);
    };

    const onMessage = (ev: MessageEvent<LocalWireMsg>) => {
      const data = ev.data;
      if (!data) return;
      if (data.senderId) {
        peers.set(data.senderId, Date.now());
        prunePeers();
      }
      if (data.kind === 'PLAYER_ACTION' && data.envelope) {
        handlers.onAction(data.envelope);
      } else if (data.kind === 'REQUEST_STATE') {
        const latest = readLocalRoomState(this.roomCode);
        if (latest) {
          channel?.postMessage({
            kind: 'STATE_UPDATE',
            senderId: this.clientId,
            state: latest,
            ts: Date.now(),
          } satisfies LocalWireMsg);
        }
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === `${STORAGE_ACTIONS_PREFIX}${this.roomCode}` && ev.newValue) {
        try {
          const list = JSON.parse(ev.newValue) as ActionEnvelope[];
          const last = list[list.length - 1];
          if (last) handlers.onAction(last);
        } catch {
          // ignore
        }
      }
    };

    channel?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);

    const heartbeat = window.setInterval(() => {
      channel?.postMessage({
        kind: 'PRESENCE_PING',
        senderId: this.clientId,
        role: 'tv',
        ts: Date.now(),
      } satisfies LocalWireMsg);
      prunePeers();
    }, 2500);

    return () => {
      window.clearInterval(heartbeat);
      channel?.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
    };
  }

  public subscribeAsPlayer(
    _playerId: string,
    handlers: {
      onState: (state: RoomState) => void;
      onPresenceChange: (count: number) => void;
      onStatusChange: (status: TransportStatus) => void;
    },
  ): () => void {
    const channel = this.getChannel();
    const peers = new Map<string, number>();
    peers.set(this.clientId, Date.now());
    handlers.onStatusChange('local');

    const prunePeers = () => {
      const cutoff = Date.now() - 8000;
      for (const [k, ts] of peers.entries()) {
        if (k !== this.clientId && ts < cutoff) peers.delete(k);
      }
      handlers.onPresenceChange(peers.size);
    };

    const onMessage = (ev: MessageEvent<LocalWireMsg>) => {
      const data = ev.data;
      if (!data) return;
      if (data.senderId) {
        peers.set(data.senderId, Date.now());
        prunePeers();
      }
      if (data.kind === 'STATE_UPDATE' && data.state) {
        handlers.onState(data.state);
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === `${STORAGE_STATE_PREFIX}${this.roomCode}` && ev.newValue) {
        try {
          handlers.onState(JSON.parse(ev.newValue) as RoomState);
        } catch {
          // ignore
        }
      }
    };

    channel?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);

    // Ask TV tab for freshest state on mount
    const initial = readLocalRoomState(this.roomCode);
    if (initial) handlers.onState(initial);
    channel?.postMessage({
      kind: 'REQUEST_STATE',
      senderId: this.clientId,
      role: 'player',
      ts: Date.now(),
    } satisfies LocalWireMsg);

    const heartbeat = window.setInterval(() => {
      channel?.postMessage({
        kind: 'PRESENCE_PING',
        senderId: this.clientId,
        role: 'player',
        ts: Date.now(),
      } satisfies LocalWireMsg);
      prunePeers();
    }, 2500);

    return () => {
      window.clearInterval(heartbeat);
      channel?.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
    };
  }
}

/* ==================== SUPABASE REALTIME TRANSPORT ==================== */

class SupabaseTransport implements RoomTransport {
  public mode: 'supabase' = 'supabase';
  private roomCode: string;
  private client: SupabaseClient;

  constructor(roomCode: string, client: SupabaseClient) {
    this.roomCode = roomCode;
    this.client = client;
  }

  public async loadRoomState(): Promise<RoomState | null> {
    const { data, error } = await this.client
      .from('party_rooms')
      .select('state')
      .eq('room_code', this.roomCode)
      .maybeSingle();

    if (error || !data) return null;
    return data.state as RoomState;
  }

  public async saveRoomState(state: RoomState, hostClientId: string): Promise<void> {
    await this.client.from('party_rooms').upsert(
      {
        room_code: this.roomCode,
        host_client_id: hostClientId,
        state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'room_code' },
    );
  }

  public async sendAction(envelope: ActionEnvelope): Promise<void> {
    await this.client.from('party_actions').insert({
      room_code: this.roomCode,
      action_id: envelope.actionId,
      player_id: envelope.playerId,
      action_type: envelope.action.type,
      payload: envelope,
    });
  }

  private setupPresence(channel: RealtimeChannel, key: string, onPresenceChange: (count: number) => void) {
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      onPresenceChange(Object.keys(state).length);
    });
    return () => {
      void channel.track({ key, at: Date.now() });
    };
  }

  public subscribeAsTv(handlers: {
    onAction: (envelope: ActionEnvelope) => void;
    onPresenceChange: (count: number) => void;
    onStatusChange: (status: TransportStatus) => void;
  }): () => void {
    handlers.onStatusChange('connecting');
    const channel = this.client.channel(`room_tv_${this.roomCode}`, {
      config: { presence: { key: `tv_${makeId()}` } },
    });

    const track = this.setupPresence(channel, 'tv', handlers.onPresenceChange);

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'party_actions',
          filter: `room_code=eq.${this.roomCode}`,
        },
        (payload) => {
          const row = payload.new as { payload?: ActionEnvelope };
          if (row?.payload) {
            handlers.onAction(row.payload);
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          handlers.onStatusChange('connected');
          track();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          handlers.onStatusChange('error');
        }
      });

    return () => {
      void this.client.removeChannel(channel);
    };
  }

  public subscribeAsPlayer(
    playerId: string,
    handlers: {
      onState: (state: RoomState) => void;
      onPresenceChange: (count: number) => void;
      onStatusChange: (status: TransportStatus) => void;
    },
  ): () => void {
    handlers.onStatusChange('connecting');
    const channel = this.client.channel(`room_player_${this.roomCode}`, {
      config: { presence: { key: `p_${playerId}` } },
    });

    const track = this.setupPresence(channel, playerId, handlers.onPresenceChange);

    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'party_rooms',
          filter: `room_code=eq.${this.roomCode}`,
        },
        (payload) => {
          const row = payload.new as { state?: RoomState };
          if (row?.state) {
            handlers.onState(row.state);
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          handlers.onStatusChange('connected');
          track();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          handlers.onStatusChange('error');
        }
      });

    void this.loadRoomState().then((s) => {
      if (s) handlers.onState(s);
    });

    return () => {
      void this.client.removeChannel(channel);
    };
  }
}

export function createRoomTransport(roomCode: string): RoomTransport {
  const client = getSupabase();
  if (client) {
    return new SupabaseTransport(roomCode, client);
  }
  return new LocalBroadcastTransport(roomCode);
}
