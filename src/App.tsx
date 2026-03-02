import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { Coordinates, Gate, GateType, RunTime, User } from './types';
import { loadGates, loadTimes, loadUsers, saveGates, saveTimes, saveUsers } from './storage';
import { distanceInMeters, formatMs, uid } from './utils';

const DEFAULT_POS: Coordinates = { lat: -23.5505, lng: -46.6333 };
const GATE_RADIUS_METERS = 35;

const userIcon = L.divIcon({ className: 'user-dot', html: '<span></span>' });
const gateIcon = (type: GateType) =>
  L.divIcon({ className: `gate-icon ${type}`, html: `<span>${type === 'start' ? 'S' : 'F'}</span>` });

const FollowUser = ({ center }: { center: Coordinates }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
};

const MapTap = ({ onTap }: { onTap: (location: Coordinates) => void }) => {
  useMapEvents({
    click(event) {
      onTap({ lat: event.latlng.lat, lng: event.latlng.lng });
    }
  });
  return null;
};

export const App = () => {
  const [users, setUsers] = useState<User[]>(() => loadUsers());
  const [gates, setGates] = useState<Gate[]>(() => loadGates());
  const [times, setTimes] = useState<RunTime[]>(() => loadTimes());
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const [position, setPosition] = useState<Coordinates>(DEFAULT_POS);
  const [selectedMapPoint, setSelectedMapPoint] = useState<Coordinates | null>(null);
  const [gateName, setGateName] = useState('');
  const [gateCity, setGateCity] = useState('');
  const [gateType, setGateType] = useState<GateType>('start');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Aguardando cruzar gate de largada...');
  const [runStart, setRunStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const currentUser = users.find((user) => user.id === currentUserId);

  useEffect(() => {
    saveUsers(users);
  }, [users]);

  useEffect(() => {
    saveGates(gates);
  }, [gates]);

  useEffect(() => {
    saveTimes(times);
  }, [times]);

  useEffect(() => {
    const watcher = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setStatus('GPS com sinal fraco. Usando última posição conhecida.');
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 7000 }
    );

    return () => navigator.geolocation.clearWatch(watcher);
  }, []);

  useEffect(() => {
    if (!runStart) return;
    const interval = window.setInterval(() => setElapsed(Date.now() - runStart), 60);
    return () => window.clearInterval(interval);
  }, [runStart]);

  useEffect(() => {
    const starts = gates.filter((gate) => gate.type === 'start');
    const finishes = gates.filter((gate) => gate.type === 'finish');

    if (!runStart) {
      const crossedStart = starts.find((gate) => distanceInMeters(position, gate.location) <= GATE_RADIUS_METERS);
      if (crossedStart) {
        setRunStart(Date.now());
        setElapsed(0);
        setStatus(`Largada em ${crossedStart.name}. Cronômetro iniciado!`);
      }
      return;
    }

    const crossedFinish = finishes.find((gate) => distanceInMeters(position, gate.location) <= GATE_RADIUS_METERS);
    if (crossedFinish && currentUser) {
      const startGate = starts[0];
      const finalElapsed = Date.now() - runStart;
      const newTime: RunTime = {
        id: uid(),
        userId: currentUser.id,
        userName: currentUser.name,
        gateStartId: startGate?.id ?? 'start',
        gateFinishId: crossedFinish.id,
        elapsedMs: finalElapsed,
        createdAt: new Date().toISOString()
      };
      setTimes((prev) => [newTime, ...prev]);
      setRunStart(null);
      setElapsed(0);
      setStatus(`Chegada em ${crossedFinish.name}! Tempo: ${formatMs(finalElapsed)}`);
    }
  }, [position, gates, runStart, currentUser]);

  const nearbyGates = useMemo(() => {
    return gates
      .filter((gate) => {
        const q = search.toLowerCase();
        return gate.name.toLowerCase().includes(q) || gate.city.toLowerCase().includes(q);
      })
      .map((gate) => ({ gate, dist: Math.round(distanceInMeters(position, gate.location)) }))
      .sort((a, b) => a.dist - b.dist);
  }, [gates, search, position]);

  const top10 = [...times].sort((a, b) => a.elapsedMs - b.elapsedMs).slice(0, 10);
  const myBest = times.filter((t) => t.userId === currentUserId).sort((a, b) => a.elapsedMs - b.elapsedMs)[0];

  const onCreateGate = () => {
    if (!currentUser || !selectedMapPoint || !gateName || !gateCity) return;
    const gate: Gate = {
      id: uid(),
      name: gateName,
      city: gateCity,
      location: selectedMapPoint,
      type: gateType,
      createdBy: currentUser.id
    };
    setGates((prev) => [gate, ...prev]);
    setGateName('');
    setGateCity('');
    setStatus(`Gate ${gate.name} criado e compartilhado.`);
  };

  const onRegister = () => {
    const exists = users.some((u) => u.email === email);
    if (exists || !email || !password || !name) return;
    const newUser: User = { id: uid(), name, email, password };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
  };

  const onLogin = () => {
    const found = users.find((u) => u.email === email && u.password === password);
    if (found) {
      setCurrentUserId(found.id);
      return;
    }

    const testUser: User = {
      id: uid(),
      name: name.trim() || 'Piloto Teste',
      email: email.trim() || `teste+${Date.now()}@appracha.local`,
      password: password || 'teste'
    };

    setUsers((prev) => [...prev, testUser]);
    setCurrentUserId(testUser.id);
  };

  if (!currentUser) {
    return (
      <div className="auth-screen">
        <h1>AppRacha</h1>
        <p>MVP mobile racing street</p>
        <input placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="auth-actions">
          <button onClick={onRegister}>Criar conta</button>
          <button onClick={onLogin}>Entrar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header>
        <h2>Olá, {currentUser.name}</h2>
        <div className="timer">{formatMs(elapsed)}</div>
        <p>{status}</p>
      </header>

      <main>
        <section className="map-panel">
          <MapContainer center={[position.lat, position.lng]} zoom={17} scrollWheelZoom style={{ height: 280 }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={[position.lat, position.lng]} icon={userIcon}>
              <Popup>Você está aqui</Popup>
            </Marker>
            {gates.map((gate) => (
              <Marker key={gate.id} position={[gate.location.lat, gate.location.lng]} icon={gateIcon(gate.type)}>
                <Popup>
                  {gate.name} - {gate.city}
                </Popup>
              </Marker>
            ))}
            <FollowUser center={position} />
            <MapTap onTap={setSelectedMapPoint} />
          </MapContainer>
          <small>Toque no mapa para marcar um gate.</small>
        </section>

        <section className="card">
          <h3>Criar Gate</h3>
          <input placeholder="Nome" value={gateName} onChange={(e) => setGateName(e.target.value)} />
          <input placeholder="Cidade" value={gateCity} onChange={(e) => setGateCity(e.target.value)} />
          <select value={gateType} onChange={(e) => setGateType(e.target.value as GateType)}>
            <option value="start">Largada</option>
            <option value="finish">Chegada</option>
          </select>
          <button onClick={onCreateGate} disabled={!selectedMapPoint}>
            Publicar gate
          </button>
        </section>

        <section className="card">
          <h3>Gates próximos</h3>
          <input placeholder="Buscar por nome/cidade" value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul>
            {nearbyGates.slice(0, 8).map(({ gate, dist }) => (
              <li key={gate.id}>
                <strong>{gate.name}</strong> · {gate.city} · {dist}m
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h3>Ranking</h3>
          <p>Seu melhor: {myBest ? formatMs(myBest.elapsedMs) : '--:--.--'}</p>
          <ol>
            {top10.map((entry) => (
              <li key={entry.id}>
                {entry.userName} — {formatMs(entry.elapsedMs)}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
};
