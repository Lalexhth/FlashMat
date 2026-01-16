import React, { useState, useEffect, useCallback, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';

const App = () => {
    const [view, setView] = useState('splash');
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [gamesPlayed, setGamesPlayed] = useState(0);
    const [activeLight, setActiveLight] = useState(null);
    const [lightColor, setLightColor] = useState('#2ecc71');
    const [gameActive, setGameActive] = useState(false);

    const [sonidos, setSonidos] = useState(true);
    const [modoOscuro, setModoOscuro] = useState(false);
    const [dificultad, setDificultad] = useState('Media');
    const [showQR, setShowQR] = useState(false);

    const timerRef = useRef(null);
    const colores = ['#FF007A', '#00E5FF', '#FFD600', '#2ecc71', '#9b59b6'];

    // Cargar datos persistentes al iniciar
    useEffect(() => {
        const savedHS = localStorage.getItem('flashmat_highscore');
        const savedGames = localStorage.getItem('flashmat_games');
        if (savedHS) setHighScore(parseInt(savedHS));
        if (savedGames) setGamesPlayed(parseInt(savedGames));
    }, []);

    const getReactionTime = () => {
        switch (dificultad) {
            case 'Fácil': return 2500;
            case 'Media': return 1500;
            case 'Difícil': return 800;
            default: return 1500;
        }
    };

    const spawnLight = useCallback(() => {
        if (timerRef.current) clearTimeout(timerRef.current);
        const randomIndex = Math.floor(Math.random() * 16);
        const randomColor = colores[Math.floor(Math.random() * colores.length)];

        setActiveLight(randomIndex);
        setLightColor(randomColor);

        timerRef.current = setTimeout(() => {
            endGame();
        }, getReactionTime());
    }, [dificultad, colores]);

    const startGame = () => {
        setScore(0);
        setGameActive(true);
        setView('playing');
        spawnLight();
    };

    const handleTileClick = (index) => {
        if (index === activeLight) {
            setScore(prev => prev + 1);
            spawnLight();
        } else {
            endGame();
        }
    };

    const endGame = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        setGameActive(false);

        // Actualizar número de partidas y persistir
        setGamesPlayed(prev => {
            const newCount = prev + 1;
            localStorage.setItem('flashmat_games', newCount);
            return newCount;
        });

        // Actualizar mejor puntaje y persistir
        if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('flashmat_highscore', score);
        }

        setView('stats');
        setActiveLight(null);
    };

    // Generar URL para el QR (Reemplaza la IP si es necesario para tu red local)
    const appUrl = window.location.href.replace('localhost', window.location.hostname);

    return (
        <div className={`app-shell ${modoOscuro ? 'dark-mode' : ''}`}>
            {view === 'splash' && (
                <div className="screen splash-bg">
                    <h1 className="logo-text">FlashMat</h1>
                    <button className="btn-comenzar" onClick={() => setView('menu')}>Comenzar</button>
                </div>
            )}

            {view === 'menu' && (
                <div className="screen menu-bg">
                    <div className="status-bar">
                        <span className="brand-text">FlashMat</span>
                        <div className="conn-status-tag">Desconectado</div>
                    </div>
                    <div className="menu-grid">
                        <div className="card green" onClick={startGame}><b>▶</b> Iniciar Juego</div>
                        <div className="card blue" onClick={() => setView('stats')}><b>📊</b> Estadísticas</div>
                        <div className="card purple" onClick={() => setView('conn')}><b>📶</b> Conexión</div>
                        <div className="card orange" onClick={() => setView('config')}><b>⚙️</b> Configuración</div>
                    </div>
                    <div className="mini-stats-panel">
                        <div className="stat-unit"><small>Mejor Puntaje</small><strong>{highScore}</strong></div>
                        <div className="stat-unit"><small>Partidas</small><strong>{gamesPlayed}</strong></div>
                    </div>
                </div>
            )}

            {view === 'config' && (
                <div className="screen config-view">
                    <header className="nav-header">
                        <button className="back-link" onClick={() => setView('menu')}>← Volver</button>
                        <h2 className="view-title">Configuración</h2>
                    </header>
                    <div className="config-card">
                        <label className="config-label">Dificultad:</label>
                        <select className="diff-selector" value={dificultad} onChange={(e) => setDificultad(e.target.value)}>
                            <option>Fácil</option>
                            <option>Media</option>
                            <option>Difícil</option>
                        </select>
                    </div>
                    <div className="config-card">
                        <h3>Preferencias:</h3>
                        <div className="setting-item"><span>Sonidos</span><input type="checkbox" checked={sonidos} onChange={() => setSonidos(!sonidos)} /></div>
                        <div className="setting-item"><span>Modo Oscuro</span><input type="checkbox" checked={modoOscuro} onChange={() => setModoOscuro(!modoOscuro)} /></div>
                    </div>
                </div>
            )}

            {view === 'conn' && (
                <div className="screen conn-view">
                    <header className="nav-header">
                        <button className="back-link" onClick={() => setView('menu')}>← Volver</button>
                        <h2 className="view-title">Conexión</h2>
                    </header>
                    <div className="bt-status-card">
                        <div className="bt-icon-placeholder">Bluetooth</div>
                        <p className="bt-text">Buscando dispositivos...</p>
                    </div>
                    <button className="action-btn blue-outline">Buscar nuevas conexiones</button>
                    <button className="action-btn qr-btn" onClick={() => setShowQR(true)}>Codigo QR</button>
                    {showQR && (
                        <div className="qr-overlay" onClick={() => setShowQR(false)}>
                            <div className="qr-box" onClick={e => e.stopPropagation()}>
                                <QRCodeSVG value={appUrl} size={180} />
                                <button className="close-qr" onClick={() => setShowQR(false)}>Cerrar</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {view === 'playing' && (
                <div className="screen game-bg">
                    <div className="header-game">
                        <button className="back-link-game" onClick={() => { if (timerRef.current) clearTimeout(timerRef.current); setView('menu'); }}>← Volver</button>
                        <span className="score-counter">Puntos: {score}</span>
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
                        <div className="reaction-timer-bar" key={score} style={{ animationDuration: `${getReactionTime()}ms` }}></div>
                    </div>
                </div>
            )}

            {view === 'stats' && (
                <div className="screen stats-bg">
                    <header className="nav-header"><button className="back-link" onClick={() => setView('menu')}>← Volver</button> <h2 className="view-title">Estadísticas</h2></header>
                    <div className="score-summary-card"><span className="trophy">🏆</span><p className="score-val">{score}</p><p className="score-label">Puntos</p></div>
                    <div className="stats-detail-row">
                        <div className="detail-box">Aciertos <p className="success-txt">{score}</p></div>
                        <div className="detail-box">Récord <p className="success-txt">{highScore}</p></div>
                    </div>
                    <button className="retry-btn" onClick={startGame}>Reintentar</button>
                </div>
            )}
        </div>
    );
};

export default App;