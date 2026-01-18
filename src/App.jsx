import React, { useState, useEffect, useCallback, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';

const App = () => {
    // Estados de navegación y juego
    const [view, setView] = useState('splash');
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [gamesPlayed, setGamesPlayed] = useState(0);

    // Estados de lógica de juego
    const [activeLight, setActiveLight] = useState(null);
    const [lightColor, setLightColor] = useState('#2ecc71');
    const [clicks, setClicks] = useState(0);
    const [hits, setHits] = useState(0);
    const [currentStreak, setCurrentStreak] = useState(0);
    const [maxStreak, setMaxStreak] = useState(0);

    // Estados de configuración
    const [sonidos, setSonidos] = useState(true);
    const [modoOscuro, setModoOscuro] = useState(false);
    const [dificultad, setDificultad] = useState('Media');
    const [showQR, setShowQR] = useState(false);

    // ESTADOS BLUETOOTH
    const [device, setDevice] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);

    const timerRef = useRef(null);
    const colores = ['#FF007A', '#00E5FF', '#FFD600', '#2ecc71', '#9b59b6'];

    // --- PARTE AGREGADA PARA ARREGLAR ERROR 404 ---
    useEffect(() => {
        const handleHashChange = () => {
            const currentHash = window.location.hash.replace('#/', '');
            if (currentHash && currentHash !== view) setView(currentHash);
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, [view]);

    const navigate = (newView) => {
        window.location.hash = `/${newView}`;
        setView(newView);
    };
    // ----------------------------------------------

    useEffect(() => {
        const savedHS = localStorage.getItem('flashmat_highscore');
        const savedGames = localStorage.getItem('flashmat_games');
        if (savedHS) setHighScore(parseInt(savedHS));
        if (savedGames) setGamesPlayed(parseInt(savedGames));
    }, []);

    // FUNCIONES BLUETOOTH
    const connectBluetooth = async () => {
        setIsConnecting(true);
        try {
            const selectedDevice = await navigator.bluetooth.requestDevice({
                acceptAllDevices: true
            });
            const server = await selectedDevice.gatt.connect();
            setDevice(selectedDevice);

            selectedDevice.addEventListener('gattserverdisconnected', () => {
                setDevice(null);
            });
        } catch (error) {
            console.error("Error Bluetooth:", error);
        } finally {
            setIsConnecting(false);
        }
    };

    const disconnectBluetooth = () => {
        if (device && device.gatt.connected) {
            device.gatt.disconnect();
            setDevice(null);
        }
    };

    // LÓGICA DE JUEGO
    const spawnLight = useCallback(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        const randomIndex = Math.floor(Math.random() * 16);
        const randomColor = colores[Math.floor(Math.random() * colores.length)];
        setActiveLight(randomIndex);
        setLightColor(randomColor);

        const time = dificultad === 'Fácil' ? 2000 : dificultad === 'Media' ? 1200 : 800;
        timerRef.current = setTimeout(() => { endGame(); }, time);
    }, [dificultad, colores]);

    const startGame = () => {
        setScore(0);
        setHits(0);
        setClicks(0);
        setCurrentStreak(0);
        navigate('playing');
        spawnLight();
    };

    const handleTileClick = (index) => {
        setClicks(prev => prev + 1);
        if (index === activeLight) {
            const newScore = score + 1;
            const newHits = hits + 1;
            const newStreak = currentStreak + 1;

            setScore(newScore);
            setHits(newHits);
            setCurrentStreak(newStreak);
            if (newStreak > maxStreak) setMaxStreak(newStreak);

            spawnLight();
        } else {
            endGame();
        }
    };

    const endGame = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        setGamesPlayed(prev => {
            const newCount = prev + 1;
            localStorage.setItem('flashmat_games', newCount);
            return newCount;
        });
        if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('flashmat_highscore', score);
        }
        navigate('stats');
    };

    const precision = clicks > 0 ? Math.round((hits / clicks) * 100) : 0;
    const appUrl = window.location.href;

    return (
        <div className={`app-shell ${modoOscuro ? 'dark-mode' : ''}`}>

            {/* SPLASH SCREEN */}
            {view === 'splash' && (
                <div className="screen splash-bg">
                    <h1 className="logo-text-splash">Beats</h1>
                    <div style={{ fontSize: '80px' }}>🐱</div>
                    <button className="action-btn" style={{ background: 'var(--green-brand)', color: 'white', marginTop: '40px', width: '200px' }} onClick={() => navigate('menu')}>Comenzar</button>
                </div>
            )}

            {/* MENU PRINCIPAL */}
            {view === 'menu' && (
                <div className="screen">
                    <div className="status-bar">
                        <span className="brand-text">FlashMat</span>
                        <div style={{ background: '#eee', padding: '5px 12px', borderRadius: '20px', fontSize: '12px', color: device ? 'var(--green-brand)' : '#888' }}>
                            {device ? '📶 Conectado' : '📶 Desconectado'}
                        </div>
                    </div>
                    <div className="menu-grid">
                        <div className="card green" onClick={startGame}><b>▶</b> Iniciar Juego</div>
                        <div className="card blue" onClick={() => navigate('stats')}><b>📊</b> Estadisticas</div>
                        <div className="card purple" onClick={() => navigate('conn')}><b>📶</b> Conexion</div>
                        <div className="card orange" onClick={() => navigate('config')}><b>⚙️</b> Configuracion</div>
                    </div>
                    <div className="mini-stats-panel" style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-around' }}>
                        <div style={{ textAlign: 'center' }}><small>Mejor Puntaje</small><br /><strong style={{ color: 'var(--blue-brand)', fontSize: '20px' }}>{highScore}</strong></div>
                        <div style={{ textAlign: 'center' }}><small>Partidas</small><br /><strong style={{ color: 'var(--green-brand)', fontSize: '20px' }}>{gamesPlayed}</strong></div>
                    </div>
                </div>
            )}

            {/* CONFIGURACION */}
            {view === 'config' && (
                <div className="screen" style={{ background: 'var(--bg-config)' }}>
                    <button className="back-link" onClick={() => navigate('menu')}>← Volver</button>
                    <h2 className="view-title">Configuracion</h2>
                    <div className="config-card">
                        <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>Dificultad:</p>
                        <select className="action-btn" value={dificultad} onChange={(e) => setDificultad(e.target.value)} style={{ background: '#f0f0f0', color: '#333' }}>
                            <option>Fácil</option>
                            <option>Media</option>
                            <option>Difícil</option>
                        </select>
                    </div>
                    <div className="config-card">
                        <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>Preferencias:</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <span>Sonidos</span>
                            <input type="checkbox" checked={sonidos} onChange={() => setSonidos(!sonidos)} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Modo Oscuro</span>
                            <input type="checkbox" checked={modoOscuro} onChange={() => setModoOscuro(!modoOscuro)} />
                        </div>
                    </div>
                </div>
            )}

            {/* CONEXION CON BLUETOOTH FUNCIONAL */}
            {view === 'conn' && (
                <div className="screen" style={{ background: 'var(--bg-conexion)' }}>
                    <button className="back-link" onClick={() => navigate('menu')}>← Volver</button>
                    <h2 className="view-title">Conexion</h2>
                    <div className="bt-status-card" style={{ textAlign: 'center', marginBottom: '30px' }}>
                        <div style={{ fontSize: '40px', color: device ? 'var(--green-brand)' : '#ccc' }}>ᛒ</div>
                        <h3 style={{ margin: '10px 0' }}>{device ? device.name : 'Bluetooth'}</h3>
                        <p style={{ fontSize: '14px', color: '#666' }}>{device ? 'Dispositivo vinculado' : 'Bluetooth: Desconectado'}</p>
                    </div>

                    {!device ? (
                        <button className="action-btn" style={{ color: '#2b58f0' }} onClick={connectBluetooth} disabled={isConnecting}>
                            {isConnecting ? 'Buscando...' : 'Buscar nuevas conexiones'}
                        </button>
                    ) : (
                        <button className="action-btn" style={{ color: '#ff4d4d' }} onClick={disconnectBluetooth}>
                            Desconectar dispositivo
                        </button>
                    )}

                    <button className="action-btn" style={{ color: '#2b58f0' }} onClick={() => setShowQR(true)}>Codigo QR</button>

                    {showQR && (
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10 }} onClick={() => setShowQR(false)}>
                            <div className="config-card" onClick={e => e.stopPropagation()}>
                                <QRCodeSVG value={appUrl} size={200} />
                                <button className="action-btn" style={{ marginTop: '20px' }} onClick={() => setShowQR(false)}>Cerrar</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* JUEGO */}
            {view === 'playing' && (
                <div className="screen">
                    <div className="status-bar">
                        <button className="back-link" onClick={() => { if (timerRef.current) clearTimeout(timerRef.current); navigate('menu'); }}>← Salir</button>
                        <span className="brand-text">Puntos: {score}</span>
                    </div>
                    <div className="mat-grid-container">
                        {[...Array(16)].map((_, i) => (
                            <div
                                key={i}
                                className={`tile-button ${activeLight === i ? 'active' : ''}`}
                                onClick={() => handleTileClick(i)}
                                style={activeLight === i ? { '--current-color': lightColor } : {}}
                            />
                        ))}
                    </div>
                    <div className="reaction-timer-container">
                        <div className="reaction-timer-bar" key={score} style={{ animationDuration: `${dificultad === 'Fácil' ? 2000 : dificultad === 'Media' ? 1200 : 800}ms` }}></div>
                    </div>
                </div>
            )}

            {/* ESTADISTICAS */}
            {view === 'stats' && (
                <div className="screen">
                    <button className="back-link" onClick={() => navigate('menu')}>← Volver</button>
                    <h2 className="view-title">Estadisticas</h2>
                    <div className="score-summary-card">
                        <div style={{ fontSize: '40px' }}>🏆</div>
                        <h1 style={{ fontSize: '50px', margin: '5px 0' }}>{score}</h1>
                        <p>Puntos</p>
                    </div>
                    <div className="stats-detail-row">
                        <div className="detail-box" style={{ textAlign: 'center' }}>Aciertos <p style={{ color: 'var(--green-brand)', fontSize: '24px', margin: '5px 0', fontWeight: 'bold' }}>{hits}</p></div>
                        <div className="detail-box" style={{ textAlign: 'center' }}>Errores <p style={{ color: '#ff4d4d', fontSize: '24px', margin: '5px 0', fontWeight: 'bold' }}>{clicks - hits}</p></div>
                    </div>

                    <div className="detail-box" style={{ padding: '15px 25px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <span>Presicion:</span>
                            <span style={{ color: 'var(--blue-brand)', fontWeight: 'bold' }}>{precision}%</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Racha Maxima:</span>
                            <span style={{ color: 'var(--green-brand)', fontWeight: 'bold' }}>{maxStreak}</span>
                        </div>
                    </div>

                    <button className="action-btn" style={{ marginTop: 'auto', background: 'var(--blue-brand)', color: 'white' }} onClick={startGame}>Reintentar</button>
                </div>
            )}
        </div>
    );
};

export default App;